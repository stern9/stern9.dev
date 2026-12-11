import type { NextApiRequest, NextApiResponse } from "next";
import Anthropic from "@anthropic-ai/sdk";
import {
  DOOFUS_MODEL,
  LIMITS,
  checkLimits,
  cleanMessages,
  cannedReply,
  estimateCostUsd,
  tiredReply,
  systemPrompt,
} from "../../lib/doofus";
import type {
  DoofusEvent,
  DoofusMeta,
  DoofusMetaSource,
} from "../../lib/doofusStream";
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

  const messages = cleanMessages(req.body?.messages);
  if (!messages) {
    return res.status(400).send("Doofus needs a question.");
  }

  const startedAt = Date.now();
  let aborted = false;
  let activeStream: ReturnType<Anthropic["messages"]["stream"]> | null = null;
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
      isAborted: () => aborted,
    });
    return res.end();
  }
  if (!checkLimits(clientIp(req))) {
    await writeSlowly(res, tiredReply(), {
      source: "rate_limited",
      startedAt,
      ttftMs: null,
      confidentlyWrong: false,
      isAborted: () => aborted,
    });
    return res.end();
  }

  const { prompt, confidentlyWrong } = systemPrompt();
  const stream = client.messages.stream({
    model: DOOFUS_MODEL,
    max_tokens: LIMITS.maxTokens,
    // Haiku thinks adaptively by default, and thinking shares max_tokens, so
    // it could use up the budget before writing any reply. Doofus is a joke
    // bot: turn thinking off (Haiku allows that at effort high or below).
    thinking: { type: "disabled" },
    output_config: { effort: "low" },
    system: prompt,
    messages,
  });
  // Stop generating (and paying) if the visitor closes the chat mid-reply.
  activeStream = stream;

  let wroteText = false;
  let firstTokenAt: number | null = null;
  try {
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        if (firstTokenAt === null) firstTokenAt = Date.now();
        writeEvent(res, { type: "text", text: event.delta.text });
        wroteText = true;
      }
    }
    const finalMessage = await stream.finalMessage();
    const inputTokens = finalMessage.usage.input_tokens;
    const outputTokens = finalMessage.usage.output_tokens;
    const estimatedCostUsd = estimateCostUsd(inputTokens, outputTokens);
    const ttftMs = firstTokenAt !== null ? firstTokenAt - startedAt : null;

    // e.g. a refusal with no text: never leave the visitor with a blank reply.
    if (!wroteText) {
      await writeSlowly(res, cannedReply(), {
        source: "empty_fallback",
        startedAt,
        ttftMs: null,
        confidentlyWrong,
        inputTokens,
        outputTokens,
        estimatedCostUsd,
        isAborted: () => aborted,
      });
    } else {
      writeEvent(res, {
        type: "meta",
        source: "model",
        model: DOOFUS_MODEL,
        inputTokens,
        outputTokens,
        estimatedCostUsd,
        ttftMs,
        latencyMs: Date.now() - startedAt,
        confidentlyWrong,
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
        isAborted: () => aborted,
      },
    );
  }
  res.end();
}
