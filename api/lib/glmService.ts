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

export class GLMServiceError extends Error {
  statusCode: number;
  code: 'MISSING_KEY' | 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK_ERROR' | 'MALFORMED_RESPONSE' | 'API_ERROR';

  constructor(
    message: string,
    statusCode: number,
    code: GLMServiceError['code']
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getGLMConfig() {
  const apiKey = process.env.ZAI_API_KEY;
  const baseUrl = (process.env.ZAI_BASE_URL || 'https://api.z.ai/api/paas/v4').replace(/\/$/, '');
  const model = process.env.ZAI_MODEL || 'glm-4.7-flash';

  if (!apiKey || apiKey === 'PASTE_MY_GLM_API_KEY_HERE') {
    throw new GLMServiceError(
      'ZAI_API_KEY is not configured in .env.local.',
      503,
      'MISSING_KEY'
    );
  }

  return { apiKey, baseUrl, model };
}

async function callGLMChat(
  messages: { role: 'system' | 'user'; content: string }[],
  temperature = 0.1
): Promise<string> {
  const { apiKey, baseUrl, model } = getGLMConfig();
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
      throw new GLMServiceError('Invalid or unauthorized ZAI_API_KEY.', response.status, 'INVALID_KEY');
    }
    if (response.status === 429) {
      throw new GLMServiceError('GLM API rate limit exceeded. Please retry shortly.', 429, 'RATE_LIMIT');
    }
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new GLMServiceError(
        `GLM API error (${response.status}): ${errText.slice(0, 200)}`,
        502,
        'API_ERROR'
      );
    }

    const rawText = await response.text();
    console.info(`[GLM] status=${response.status} content-type=${response.headers.get('content-type')} body_len=${rawText.length}`);

    if (!rawText || !rawText.trim()) {
      throw new GLMServiceError('GLM API returned an empty response body.', 502, 'MALFORMED_RESPONSE');
    }

    let data: { choices?: Array<{ message?: { content?: string } }> };
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new GLMServiceError('GLM API returned non-JSON response.', 502, 'MALFORMED_RESPONSE');
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new GLMServiceError('GLM API returned an empty or malformed message.', 502, 'MALFORMED_RESPONSE');
    }

    return content;
  } catch (err: unknown) {
    clearTimeout(timeout);
    if (err instanceof GLMServiceError) throw err;
    const msg = err instanceof Error ? err.message : 'Network error';
    throw new GLMServiceError(`Network failure calling GLM API: ${msg}`, 504, 'NETWORK_ERROR');
  }
}

export function validateParsedDisruption(raw: unknown): ParsedDisruption {
  if (!raw || typeof raw !== 'object') {
    throw new GLMServiceError('Parsed disruption is not a JSON object.', 502, 'MALFORMED_RESPONSE');
  }
  const obj = raw as Record<string, unknown>;
  const validTypes = ['teacher', 'room', 'unknown'];
  const validConf = ['high', 'medium', 'low'];

  if (!validTypes.includes(String(obj.resource_type))) {
    throw new GLMServiceError('Invalid resource_type in GLM response.', 502, 'MALFORMED_RESPONSE');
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

export interface AssistantAnalysis {
  intent: 'chat' | 'disruption';
  reply?: string;
  parsed?: ParsedDisruption;
}

export async function analyzeMessageWithGLM(message: string): Promise<AssistantAnalysis> {
  const today = new Date().toISOString().split('T')[0];
  const systemPrompt = `You are ClassRescue AI, a helpful assistant for college timetable coordinators.
First decide if the user's message is a normal conversational greeting/question (intent: "chat") or a timetable disruption report (intent: "disruption").
Return ONLY valid JSON:
For normal conversation (e.g. "Hi", "Hello", "How are you?"):
{
  "intent": "chat",
  "reply": "A natural, friendly, concise response as ClassRescue AI."
}
For timetable disruptions (e.g. faculty leave, room unavailable, lab issue, or ambiguous disruption):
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

  const content = await callGLMChat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message },
    ],
    0.2
  );

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { intent: 'chat', reply: content.trim() };
  }

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(jsonMatch[0]);
  } catch {
    throw new GLMServiceError('Failed to parse JSON from GLM response.', 502, 'MALFORMED_RESPONSE');
  }

  if (raw.intent === 'chat') {
    return {
      intent: 'chat',
      reply: typeof raw.reply === 'string' && raw.reply ? raw.reply : 'Hello! How can I help with today\'s timetable?',
    };
  }

  const parsed = validateParsedDisruption(raw.parsed ?? raw);
  return { intent: 'disruption', parsed };
}

export async function parseDisruptionWithGLM(message: string): Promise<ParsedDisruption> {
  const res = await analyzeMessageWithGLM(message);
  if (res.intent === 'disruption' && res.parsed) {
    return res.parsed;
  }
  return validateParsedDisruption({
    resource_type: 'unknown',
    resource_name: '',
    disruption_type: 'unknown',
    start_time: '',
    end_time: null,
    confidence: 'low',
    clarification_needed: true,
    clarification_question: res.reply || 'Please specify which teacher or room is affected and from what time.',
  });
}

export async function generateSchedulingExplanation(details: {
  className: string;
  subject: string;
  oldTeacher: string;
  newTeacher: string;
  oldRoom: string;
  newRoom: string;
  timeSlot: string;
}): Promise<string> {
  return callGLMChat(
    [
      {
        role: 'system',
        content: 'Write a concise 1-sentence explanation for a college timetable coordinator explaining why this conflict-free reassignment works.',
      },
      { role: 'user', content: JSON.stringify(details) },
    ],
    0.3
  );
}

export async function generateStudentAnnouncement(details: {
  className: string;
  subject: string;
  timeSlot: string;
  newTeacher: string;
  newRoom: string;
}): Promise<string> {
  return callGLMChat(
    [
      {
        role: 'system',
        content: 'Write a short, clear 1-sentence student notice starting with "Notice:" including class, subject, time, faculty, and room.',
      },
      { role: 'user', content: JSON.stringify(details) },
    ],
    0.2
  );
}

export async function checkGLMHealth(): Promise<{
  connected: boolean;
  model: string;
  baseUrl: string;
}> {
  const { baseUrl, model } = getGLMConfig();
  await callGLMChat([{ role: 'user', content: 'Reply with OK.' }], 0);
  return { connected: true, model, baseUrl };
}
