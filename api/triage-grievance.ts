import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { title, description } = req.body || {};
  if (!title || !description) {
    return res.status(400).json({ ok: false, error: 'Title and description are required.' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  const baseUrl = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

  if (!apiKey) {
    return res.status(200).json({
      ok: true,
      mode: 'fallback',
      category: 'Academic',
      urgency: 'Medium',
      assigned_department: 'Academic Affairs',
    });
  }

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          {
            role: 'system',
            content: `Categorize this college student grievance and return ONLY valid JSON:
{
  "category": "Timetable" | "Infrastructure" | "Faculty" | "Attendance" | "Examination" | "General",
  "urgency": "Low" | "Medium" | "High" | "Critical",
  "assigned_department": "Timetable Cell" | "IT & Labs" | "Academic Affairs" | "Examination Cell" | "Facilities"
}`,
          },
          { role: 'user', content: `Title: ${title}\nDescription: ${description}` },
        ],
      }),
    });

    const rawText = await response.text();
    const data = JSON.parse(rawText);
    const content = data?.choices?.[0]?.message?.content || '';
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error('Invalid JSON from Groq');
    }
    const parsed = JSON.parse(match[0]);
    return res.status(200).json({ ok: true, mode: 'groq_api', ...parsed });
  } catch {
    return res.status(200).json({
      ok: true,
      mode: 'fallback',
      category: 'General',
      urgency: 'Medium',
      assigned_department: 'Academic Affairs',
    });
  }
}
