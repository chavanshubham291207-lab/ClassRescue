import type { VercelRequest, VercelResponse } from '@vercel/node';
import { analyzeMessageWithGroq, GroqServiceError, type ParsedDisruption } from './lib/groqService';

function demoFallbackParse(message: string): ParsedDisruption {
  const lower = message.toLowerCase();
  const today = new Date().toISOString().split('T')[0];

  const teachers = ['patil', 'kulkarni', 'joshi', 'deshmukh'];
  const rooms = ['lab 1', 'lab 2', '301', '302', '303'];

  let resource_type: 'teacher' | 'room' | 'unknown' = 'unknown';
  let resource_name = '';

  for (const t of teachers) {
    if (lower.includes(t)) {
      resource_type = 'teacher';
      resource_name = t.charAt(0).toUpperCase() + t.slice(1);
      break;
    }
  }

  if (resource_type === 'unknown') {
    for (const r of rooms) {
      if (lower.includes(r)) {
        resource_type = 'room';
        resource_name = r.startsWith('lab') ? `Lab ${r.split(' ')[1]}` : r;
        break;
      }
    }
  }

  if (resource_type === 'unknown') {
    return {
      resource_type: 'unknown',
      resource_name: '',
      disruption_type: 'unknown',
      start_time: '',
      end_time: null,
      affected_date: today,
      confidence: 'low',
      clarification_needed: true,
      clarification_question:
        'I could not identify which teacher or room is affected. Please specify the faculty name or room and the time.',
    };
  }

  const timeMatch = lower.match(/(?:after|from|post|at|since)\s*(\d{1,2})/);
  const start_time = timeMatch ? timeMatch[1] : '10';

  return {
    resource_type,
    resource_name,
    disruption_type: resource_type === 'teacher' ? 'leave' : 'unavailable',
    start_time,
    end_time: null,
    affected_date: today,
    confidence: 'high',
    clarification_needed: false,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, history, timetableContext } = req.body || {};
  if (!message || typeof message !== 'string' || message.trim().length < 2) {
    return res.status(400).json({ ok: false, error: 'Please provide a valid message.' });
  }

  try {
    const analysis = await analyzeMessageWithGroq(
      message.trim(),
      Array.isArray(history) ? history : [],
      typeof timetableContext === 'string' ? timetableContext : undefined
    );
    return res.status(200).json({
      ok: true,
      mode: 'groq_api',
      intent: analysis.intent,
      reply: analysis.reply,
      parsed: analysis.parsed,
    });
  } catch (err: unknown) {
    if (err instanceof GroqServiceError && err.code === 'MISSING_KEY') {
      const parsed = demoFallbackParse(message);
      return res.status(200).json({
        ok: true,
        mode: 'demo_fallback',
        intent: 'disruption',
        parsed,
        notice: 'GROQ_API_KEY is not configured. Using local deterministic parser.',
      });
    }

    if (err instanceof GroqServiceError) {
      return res.status(err.statusCode).json({ ok: false, error: err.message, code: err.code });
    }

    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ ok: false, error: `Failed to parse disruption: ${msg}` });
  }
}
