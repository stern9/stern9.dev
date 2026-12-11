import type { NextApiRequest, NextApiResponse } from "next";
import Anthropic from "@anthropic-ai/sdk";
import {
  DOOFUS_MODEL,
  LIMITS,
  checkLimits,
  cleanMessages,
  cannedReply,
  estimateCostUsd,
  maskMessages,
  tiredReply,
  systemPrompt,
} from "../../lib/doofus";
import type {
  DoofusEvent,
  DoofusMeta,
  DoofusMetaSource,
} from "../../lib/doofusStream";
import { DOOFUS_TOOLS, runDoofusTool } from "../../lib/doofusTools";
import { clientIp } from "../../lib/rateLimit";

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function writeEvent(res: NextApiResponse, event: DoofusEvent) {
  if (!res.writableEnded && !res.destroyed) {
    res.write(JSON.stringify(event) + "\n");
  }
}

type FallbackMetaOptions = {
  source: Exclude<DoofusMetaSource, "model">;
  startedAt: number;
  ttftMs: number | null;
  confidentlyWrong: boolean;
  piiMasked: number;
  piiCategories: Record<string, number>;
  inputTokens?: number | null;
  outputTokens?: number | null;
  estimatedCostUsd?: number | null;
  isAborted?: () => boolean;
};

// "Type out" a canned reply so it feels like the real thing, then emit its meta.
async function writeSlowly(
  res: NextApiResponse,
  text: string,
  meta: FallbackMetaOptions,
) {
  for (const word of text.split(/(?<= )/)) {
    if (meta.isAborted?.() || res.destroyed || res.writableEnded) return;
    writeEvent(res, { type: "text", text: word });
    await sleep(35);
  }
  if (meta.isAborted?.() || res.destroyed || res.writableEnded) return;

  const finalMeta: DoofusMeta = {
    source: meta.source,
    model: DOOFUS_MODEL,
    inputTokens: meta.inputTokens ?? null,
    outputTokens: meta.outputTokens ?? null,
    estimatedCostUsd: meta.estimatedCostUsd ?? null,
    ttftMs: meta.ttftMs,
    latencyMs: Date.now() - meta.startedAt,
    confidentlyWrong: meta.confidentlyWrong,
    piiMasked: meta.piiMasked,
    piiCategories: meta.piiCategories,
  };
  writeEvent(res, { type: "meta", ...finalMeta });
}

// The widget sends at most the last few short messages (see recentHistory);
// refuse anything bigger before parsing.
export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).send("Method not allowed.");
  }

  const rawMessages = cleanMessages(req.body?.messages);
  if (!rawMessages) {
    return res.status(400).send("Doofus needs a question.");
  }

  const {
    messages: maskedMessages,
    piiMasked,
    piiCategories,
  } = maskMessages(rawMessages);

  const startedAt = Date.now();
  let aborted = false;
  let activeStream: ReturnType<Anthropic["messages"]["stream"]> | null = null;
  // Stop generating (and paying) if the visitor closes the chat mid-reply.
  res.on("close", () => {
    if (!res.writableEnded) {
      aborted = true;
      activeStream?.abort();
    }
  });

  res.writeHead(200, {
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-store",
    // Tell Nginx not to buffer, so the reply streams event by event.
    "X-Accel-Buffering": "no",
  });

  if (!client) {
    await writeSlowly(res, cannedReply(), {
      source: "no_key",
      startedAt,
      ttftMs: null,
      confidentlyWrong: false,
      piiMasked,
      piiCategories,
      isAborted: () => aborted,
    });
    return res.end();
  }

  const ip = clientIp(req);
  if (!checkLimits(ip)) {
    await writeSlowly(res, tiredReply(), {
      source: "rate_limited",
      startedAt,
      ttftMs: null,
      confidentlyWrong: false,
      piiMasked,
      piiCategories,
      isAborted: () => aborted,
    });
    return res.end();
  }

  const { prompt, confidentlyWrong } = systemPrompt();
  const conversation: Anthropic.MessageParam[] = [...maskedMessages];

  let wroteText = false;
  let lastChar = "";
  let needsSeparator = false;
  let firstTokenAt: number | null = null;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let hasModelUsage = false;
  let toolRounds = 0;

  try {
    for (let step = 0; step <= LIMITS.maxToolRounds; step += 1) {
      if (aborted) return;

      // Count extra tool-loop calls against the visitor & daily budget too.
      if (step > 0 && !checkLimits(ip)) {
        const prefix = wroteText && lastChar && !/\s/.test(lastChar) ? " " : "";
        await writeSlowly(res, prefix + tiredReply(), {
          source: "rate_limited",
          startedAt,
          ttftMs: firstTokenAt !== null ? firstTokenAt - startedAt : null,
          confidentlyWrong,
          piiMasked,
          piiCategories,
          inputTokens: hasModelUsage ? totalInputTokens : null,
          outputTokens: hasModelUsage ? totalOutputTokens : null,
          estimatedCostUsd: hasModelUsage
            ? estimateCostUsd(totalInputTokens, totalOutputTokens)
            : null,
          isAborted: () => aborted,
        });
        return res.end();
      }

      const allowMoreTools = toolRounds < LIMITS.maxToolRounds;
      const stream = client.messages.stream({
        model: DOOFUS_MODEL,
        max_tokens: LIMITS.maxTokens,
        // Haiku thinks adaptively by default, and thinking shares max_tokens, so
        // it could use up the budget before writing any reply. Doofus is a joke
        // bot: turn thinking off (Haiku allows that at effort high or below).
        thinking: { type: "disabled" },
        output_config: { effort: "low" },
        system: prompt,
        tools: DOOFUS_TOOLS,
        ...(allowMoreTools ? {} : { tool_choice: { type: "none" } }),
        messages: conversation,
      });
      activeStream = stream;

      for await (const event of stream) {
        if (aborted) return;
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          let chunk = event.delta.text;
          if (!chunk) continue;
          if (needsSeparator) {
            if (lastChar && !/\s/.test(lastChar) && !/^\s/.test(chunk)) {
              chunk = " " + chunk;
            }
            needsSeparator = false;
          }
          if (firstTokenAt === null) firstTokenAt = Date.now();
          writeEvent(res, { type: "text", text: chunk });
          wroteText = true;
          lastChar = chunk[chunk.length - 1];
        }
      }

      const finalMessage = await stream.finalMessage();
      totalInputTokens += finalMessage.usage.input_tokens;
      totalOutputTokens += finalMessage.usage.output_tokens;
      hasModelUsage = true;

      const toolUseBlocks = finalMessage.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
      );

      if (
        finalMessage.stop_reason === "tool_use" &&
        toolUseBlocks.length > 0 &&
        toolRounds < LIMITS.maxToolRounds
      ) {
        const toolResults: Anthropic.ToolResultBlockParam[] = [];
        for (const block of toolUseBlocks) {
          if (aborted) return;
          const inputObj =
            block.input &&
            typeof block.input === "object" &&
            !Array.isArray(block.input)
              ? (block.input as Record<string, unknown>)
              : {};
          const { result, summary } = runDoofusTool(block.name, inputObj);
          writeEvent(res, {
            type: "tool",
            name: block.name,
            input: inputObj,
            summary,
          });
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify(result),
          });
        }
        toolRounds += 1;
        conversation.push(
          { role: "assistant", content: finalMessage.content },
          { role: "user", content: toolResults },
        );
        if (wroteText) needsSeparator = true;
        continue;
      }

      break;
    }

    if (aborted) return;

    const estimatedCostUsd = estimateCostUsd(
      totalInputTokens,
      totalOutputTokens,
    );
    const ttftMs = firstTokenAt !== null ? firstTokenAt - startedAt : null;

    // e.g. a refusal with no text: never leave the visitor with a blank reply.
    if (!wroteText) {
      await writeSlowly(res, cannedReply(), {
        source: "empty_fallback",
        startedAt,
        ttftMs: null,
        confidentlyWrong,
        piiMasked,
        piiCategories,
        inputTokens: hasModelUsage ? totalInputTokens : null,
        outputTokens: hasModelUsage ? totalOutputTokens : null,
        estimatedCostUsd: hasModelUsage ? estimatedCostUsd : null,
        isAborted: () => aborted,
      });
    } else {
      writeEvent(res, {
        type: "meta",
        source: "model",
        model: DOOFUS_MODEL,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        estimatedCostUsd,
        ttftMs,
        latencyMs: Date.now() - startedAt,
        confidentlyWrong,
        piiMasked,
        piiCategories,
      });
    }
  } catch (error) {
    if (aborted || error instanceof Anthropic.APIUserAbortError) return;
    if (error instanceof Anthropic.APIError) {
      console.error(`Doofus API error ${error.status}:`, error.message);
    } else {
      console.error("Doofus error:", error);
    }
    await writeSlowly(
      res,
      wroteText ? " ...wait, what was I saying?" : cannedReply(),
      {
        source: "api_error",
        startedAt,
        ttftMs: firstTokenAt !== null ? firstTokenAt - startedAt : null,
        confidentlyWrong,
        piiMasked,
        piiCategories,
        inputTokens: hasModelUsage ? totalInputTokens : null,
        outputTokens: hasModelUsage ? totalOutputTokens : null,
        estimatedCostUsd: hasModelUsage
          ? estimateCostUsd(totalInputTokens, totalOutputTokens)
          : null,
        isAborted: () => aborted,
      },
    );
  }
  res.end();
}
