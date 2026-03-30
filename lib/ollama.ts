const OLLAMA_BASE = process.env.OLLAMA_URL || "http://localhost:11434";

export async function detectModel(): Promise<string> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`);
    if (!res.ok) throw new Error("Ollama not reachable");
    const data = await res.json();
    const models = data.models as Array<{ name: string; size: number }>;
    if (!models || models.length === 0) {
      throw new Error("No models found. Run: ollama pull llama3.1");
    }
    // Prefer llama3.1, then llama3, then any model
    const preferred = ["llama3.1", "llama3.2", "llama3", "mistral", "gemma2"];
    for (const p of preferred) {
      const found = models.find((m) => m.name.startsWith(p));
      if (found) return found.name;
    }
    return models[0].name;
  } catch (e) {
    throw new Error(
      `Cannot connect to Ollama at ${OLLAMA_BASE}. Make sure it's running (ollama serve). Error: ${e}`
    );
  }
}

export async function generate(
  model: string,
  prompt: string
): Promise<string> {
  const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      options: { temperature: 0.7 },
    }),
  });
  if (!res.ok) {
    throw new Error(`Ollama error: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.response;
}

export async function* streamGenerate(
  model: string,
  prompt: string
): AsyncGenerator<string> {
  const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt,
      stream: true,
      options: { temperature: 0.7 },
    }),
  });
  if (!res.ok) {
    throw new Error(`Ollama error: ${res.status} ${await res.text()}`);
  }
  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const json = JSON.parse(line);
        if (json.response) yield json.response;
      } catch {
        // skip malformed lines
      }
    }
  }
}

export function parseJSON<T>(text: string): T {
  // Try to extract JSON from the response, handling markdown code fences
  let cleaned = text.trim();
  const jsonMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    cleaned = jsonMatch[1].trim();
  }
  // Also try to find JSON object directly
  const objMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objMatch) {
    cleaned = objMatch[0];
  }
  return JSON.parse(cleaned);
}
