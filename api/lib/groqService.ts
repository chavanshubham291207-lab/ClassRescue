export interface ParsedDisruption {
  resource_type: 'teacher' | 'room' | 'unknown';
  resource_name: string;
  disruption_type: string;
  start_time: string;
  end_time: string | null;
  affected_date: string;
  confidence: 'high' | 'medium' | 'low';
  clarification_needed: boolean;
  clarification_question?: string;
}

export interface AssistantAnalysis {
  intent: 'chat' | 'disruption';
  reply?: string;
  parsed?: ParsedDisruption;
}

export class GroqServiceError extends Error {
  statusCode: number;
  code: 'MISSING_KEY' | 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK_ERROR' | 'MALFORMED_RESPONSE' | 'API_ERROR';

  constructor(message: string, statusCode: number, code: GroqServiceError['code']) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getGroqConfig() {
  const apiKey = process.env.GROQ_API_KEY;
  const baseUrl = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

  if (!apiKey || apiKey === 'your-groq-api-key') {
    throw new GroqServiceError('GROQ_API_KEY is not configured in .env.local.', 503, 'MISSING_KEY');
  }

  return { apiKey, baseUrl, model };
}

export async function verifyGroqModel(): Promise<{ available: boolean; model: string; baseUrl: string }> {
  const { apiKey, baseUrl, model } = getGroqConfig();
  const resp = await fetch(`${baseUrl}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (resp.status === 401 || resp.status === 403) {
    throw new GroqServiceError('Invalid or unauthorized GROQ_API_KEY.', resp.status, 'INVALID_KEY');
  }
  if (!resp.ok) {
    throw new GroqServiceError(`Groq models check failed (${resp.status}).`, 502, 'API_ERROR');
  }
  const data = (await resp.json()) as { data?: Array<{ id: string }> };
  const exists = Boolean(data.data?.some((m) => m.id === model));
  return { available: exists, model, baseUrl };
}

async function callGroqChat(
  messages: { role: 'system' | 'user'; content: string }[],
  temperature = 0.2
): Promise<string> {
  const { apiKey, baseUrl, model } = getGroqConfig();
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ model, messages, temperature }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.status === 401 || response.status === 403) {
        throw new GroqServiceError('Invalid or unauthorized GROQ_API_KEY.', response.status, 'INVALID_KEY');
      }
      if (response.status === 429) {
        throw new GroqServiceError('Groq API rate limit exceeded. Please retry shortly.', 429, 'RATE_LIMIT');
      }
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new GroqServiceError(`Groq API error (${response.status}): ${errText.slice(0, 200)}`, 502, 'API_ERROR');
      }

      const rawText = await response.text();
      console.info(`[Groq] status=${response.status} model=${model} body_len=${rawText.length}`);

      if (!rawText || !rawText.trim()) {
        throw new GroqServiceError('Groq API returned an empty response body.', 502, 'MALFORMED_RESPONSE');
      }

      const data = JSON.parse(rawText) as { choices?: Array<{ message?: { content?: string } }> };
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new GroqServiceError('Groq API returned an empty or malformed message.', 502, 'MALFORMED_RESPONSE');
      }

      return content;
    } catch (err: unknown) {
      clearTimeout(timeout);
      if (err instanceof GroqServiceError) throw err;
      const msg = err instanceof Error ? err.message : 'Network error';
      const cause = err instanceof Error && 'cause' in err ? String((err as { cause?: unknown }).cause) : '';
      console.error(`[Groq] attempt=${attempt} network error: ${msg} ${cause}`);
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      throw new GroqServiceError(`Network failure calling Groq API: ${msg}`, 504, 'NETWORK_ERROR');
    }
  }
  throw new GroqServiceError('Network failure calling Groq API.', 504, 'NETWORK_ERROR');
}

export function validateParsedDisruption(raw: unknown): ParsedDisruption {
  if (!raw || typeof raw !== 'object') {
    throw new GroqServiceError('Parsed disruption is not a JSON object.', 502, 'MALFORMED_RESPONSE');
  }
  const obj = raw as Record<string, unknown>;
  const validTypes = ['teacher', 'room', 'unknown'];
  const validConf = ['high', 'medium', 'low'];

  if (!validTypes.includes(String(obj.resource_type))) {
    throw new GroqServiceError('Invalid resource_type in Groq response.', 502, 'MALFORMED_RESPONSE');
  }

  return {
    resource_type: obj.resource_type as ParsedDisruption['resource_type'],
    resource_name: typeof obj.resource_name === 'string' ? obj.resource_name.trim() : '',
    disruption_type: typeof obj.disruption_type === 'string' ? obj.disruption_type : 'unavailable',
    start_time: typeof obj.start_time === 'string' ? obj.start_time.trim() : '',
    end_time: typeof obj.end_time === 'string' ? obj.end_time.trim() : null,
    affected_date:
      typeof obj.affected_date === 'string' && obj.affected_date
        ? obj.affected_date
        : new Date().toISOString().split('T')[0],
    confidence: validConf.includes(String(obj.confidence))
      ? (obj.confidence as ParsedDisruption['confidence'])
      : 'medium',
    clarification_needed: Boolean(obj.clarification_needed),
    clarification_question:
      typeof obj.clarification_question === 'string' ? obj.clarification_question : undefined,
  };
}

export async function analyzeMessageWithGroq(
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
  timetableContext?: string
): Promise<AssistantAnalysis> {
  const today = new Date().toISOString().split('T')[0];
  const systemPrompt = `You are ClassRescue AI, a friendly, intelligent, professional college campus assistant.
You support English, Hindi, and Hinglish, and handle spelling mistakes or informal language naturally.
Always reply in the language used by the user.
${timetableContext ? `\nAuthorized Campus Data Snapshot:\n${timetableContext}\n` : ''}
CRITICAL RULES:
- Never invent faculty names, classrooms, lecture times, or attendance values not present in the snapshot above.
- Never return robotic or incomplete fragments. Format helpful answers with clear headings, bullet points, and recommended actions.
- First decide if the user's message is a normal conversation, greeting, or campus/timetable Q&A (intent: "chat") or a timetable disruption report that needs rescheduling (intent: "disruption").
Return ONLY valid JSON:
For normal conversation, greetings, Hinglish/Hindi chat, or timetable/room/attendance Q&A:
{
  "intent": "chat",
  "reply": "A natural, well-structured response using the authorized campus data above."
}
For timetable disruptions (faculty leave, room unavailable, lab issue, or ambiguous disruption):
{
  "intent": "disruption",
  "parsed": {
    "resource_type": "teacher" | "room" | "unknown",
    "resource_name": "string (e.g. Patil, Kulkarni, Joshi, Deshmukh, Lab 2, 301, 302, 303)",
    "disruption_type": "string (e.g. leave, unavailable, equipment_failure, maintenance)",
    "start_time": "string (hour like 10, 11, 12, or empty if unclear)",
    "end_time": "string | null",
    "affected_date": "${today}",
    "confidence": "high" | "medium" | "low",
    "clarification_needed": boolean,
    "clarification_question": "string (only if clarification_needed is true)"
  }
}
Never guess missing disruption details; set clarification_needed to true if ambiguous.`;

  const recentHistory = history.slice(-8).map((h) => ({
    role: h.role as 'user' | 'assistant',
    content: h.content,
  }));

  const content = await callGroqChat(
    [
      { role: 'system', content: systemPrompt },
      ...(recentHistory as Array<{ role: 'system' | 'user'; content: string }>),
      { role: 'user', content: message },
    ],
    0.25
  );

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { intent: 'chat', reply: content.trim() };
  }

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(jsonMatch[0]);
  } catch {
    throw new GroqServiceError('Failed to parse JSON from Groq response.', 502, 'MALFORMED_RESPONSE');
  }

  if (raw.intent === 'chat') {
    return {
      intent: 'chat',
      reply: typeof raw.reply === 'string' && raw.reply ? raw.reply : "Hello! How can I help with today's timetable?",
    };
  }

  const parsed = validateParsedDisruption(raw.parsed ?? raw);
  return { intent: 'disruption', parsed };
}
