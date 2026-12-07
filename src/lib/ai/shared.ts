// AI types and helpers that are safe to import from client components.
// Nothing here may describe which real provider or model is behind a public model.

export type ProviderKind = "openai" | "anthropic" | "google" | "openai_compatible";
export const PROVIDER_KINDS: ProviderKind[] = ["openai", "anthropic", "google", "openai_compatible"];

export const PROVIDER_META: Record<
  ProviderKind,
  { title: string; defaultBaseUrl: string; keyPlaceholder: string; keyHint: string; modelPlaceholder: string }
> = {
  openai: {
    title: "OpenAI",
    defaultBaseUrl: "https://api.openai.com/v1",
    keyPlaceholder: "sk-…",
    keyHint: "platform.openai.com → API keys.",
    modelPlaceholder: "e.g. gpt-5-nano",
  },
  anthropic: {
    title: "Anthropic",
    defaultBaseUrl: "https://api.anthropic.com",
    keyPlaceholder: "sk-ant-…",
    keyHint: "platform.claude.com → API keys.",
    modelPlaceholder: "e.g. claude-haiku-5-5",
  },
  google: {
    title: "Google Gemini",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    keyPlaceholder: "AIza…",
    keyHint: "aistudio.google.com → Get API key.",
    modelPlaceholder: "e.g. gemini-2.5-flash",
  },
  openai_compatible: {
    title: "OpenAI-compatible",
    defaultBaseUrl: "",
    keyPlaceholder: "API key",
    keyHint: "Any API that speaks the OpenAI Chat Completions format.",
    modelPlaceholder: "the provider's model id",
  },
};

/** Ready-made base URLs for popular OpenAI-compatible providers. */
export const COMPATIBLE_PRESETS: { name: string; url: string }[] = [
  { name: "OpenRouter", url: "https://openrouter.ai/api/v1" },
  { name: "Groq", url: "https://api.groq.com/openai/v1" },
  { name: "DeepSeek", url: "https://api.deepseek.com/v1" },
  { name: "Mistral", url: "https://api.mistral.ai/v1" },
  { name: "xAI", url: "https://api.x.ai/v1" },
  { name: "Together", url: "https://api.together.xyz/v1" },
  { name: "Fireworks", url: "https://api.fireworks.ai/inference/v1" },
  { name: "Ollama (self-hosted)", url: "http://localhost:11434/v1" },
];

/** What the browser is allowed to know about a model. */
export interface PublicModel {
  slug: string;
  name: string;
  description: string;
}

export interface ProviderAdminView {
  id: string;
  name: string;
  kind: ProviderKind;
  baseUrl: string;
  enabled: boolean;
  apiKey: { set: boolean; hint: string };
  modelCount: number;
}

export interface ModelAdminView {
  id: string;
  slug: string;
  displayName: string;
  description: string;
  creator: string;
  providerId: string;
  upstreamModel: string;
  instructions: string;
  maxOutputTokens: number;
  temperature: number | null;
  extraParams: string; // JSON text
  planIds: string[];
  enabled: boolean;
  isDefault: boolean;
  sort: number;
  stats: { requests: number; errors: number; inputTokens: number; outputTokens: number };
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** Lines streamed by /api/ai/chat (newline-delimited JSON). */
export type ChatStreamLine = { t: "text"; v: string } | { t: "error"; v: string } | { t: "done" };

export const SLUG_RE = /^[a-z0-9][a-z0-9.-]{0,47}$/;

export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
