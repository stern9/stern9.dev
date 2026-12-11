// Shared by the Doofus chat widget and its API route, so keep it free of
// server-only imports.

export type DoofusMetaSource =
  | "model"
  | "no_key"
  | "rate_limited"
  | "api_error"
  | "empty_fallback";

export type DoofusToolTrace = {
  name: string;
  input: Record<string, unknown>;
  summary: string;
};

export type DoofusMeta = {
  source: DoofusMetaSource;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  estimatedCostUsd: number | null;
  ttftMs: number | null;
  latencyMs: number;
  confidentlyWrong: boolean;
  piiMasked: number;
  piiCategories: Record<string, number>;
};

export type DoofusEvent =
  | { type: "text"; text: string }
  | ({ type: "tool" } & DoofusToolTrace)
  | ({ type: "meta" } & DoofusMeta);
