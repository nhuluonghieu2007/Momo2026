export interface QwenMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface QwenChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

export function getQwenConfig() {
  const apiKey =
    process.env.LLM_API_KEY?.trim() ||
    process.env.QWEN_API_KEY?.trim() ||
    process.env.GROQ_API_KEY?.trim() ||
    "";

  const isGroqKey = apiKey.startsWith("gsk_");

  const baseUrl = (
    process.env.LLM_BASE_URL?.trim() ||
    process.env.QWEN_BASE_URL?.trim() ||
    (isGroqKey
      ? "https://api.groq.com/openai/v1"
      : apiKey
        ? "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
        : "http://localhost:11434/v1")
  ).replace(/\/+$/, "");

  const model =
    process.env.LLM_MODEL?.trim() ||
    process.env.QWEN_MODEL?.trim() ||
    (isGroqKey ? "qwen/qwen3.8-27b" : "qwen3.8");

  return { apiKey, baseUrl, model };
}

function extractJsonText(raw: string): string {
  const withoutThink = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trim();
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(withoutThink);
  const candidate = (fenceMatch ? fenceMatch[1] : withoutThink).trim();

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

export async function callQwenJson<T>(options: {
  systemPrompt?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T> {
  const { apiKey, baseUrl, model } = getQwenConfig();

  const payloadMessages: QwenMessage[] = [];
  if (options.systemPrompt) {
    payloadMessages.push({ role: "system", content: options.systemPrompt });
  }
  for (const msg of options.messages) {
    payloadMessages.push({ role: msg.role, content: msg.content });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: payloadMessages,
      temperature: options.temperature ?? 0.2,
      max_tokens: 2048,
    }),
    signal: AbortSignal.timeout(options.timeoutMs ?? 20000),
  });

  const data = (await res.json()) as QwenChatCompletionResponse;

  if (!res.ok) {
    throw new Error(
      data?.error?.message || `Qwen API error (${res.status})`
    );
  }

  const rawContent = data?.choices?.[0]?.message?.content;
  if (typeof rawContent !== "string" || !rawContent.trim()) {
    throw new Error("Empty response from Qwen3.8");
  }

  const cleanedJson = extractJsonText(rawContent);
  return JSON.parse(cleanedJson) as T;
}
