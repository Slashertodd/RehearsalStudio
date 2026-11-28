const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
const respond = (statusCode, payload) => ({ statusCode, headers, body: JSON.stringify(payload) });

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return respond(405, { error: 'Use POST.' });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return respond(503, { error: 'AI service is not configured on the server.' });
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return respond(400, { error: 'Invalid request.' }); }
  const script = typeof body.script === 'string' ? body.script.trim() : '';
  const title = typeof body.title === 'string' ? body.title.slice(0, 150) : 'Untitled';
  const focus = typeof body.focus === 'string' ? body.focus.slice(0, 150) : 'the whole scene';
  if (!script || script.length > 42000) return respond(400, { error: 'Script must contain between 1 and 42,000 characters.' });
  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a thoughtful UK acting coach. Return ONLY a JSON object with exactly five string keys: Who, Where, When, What, Summary. Analyse the Four Ws of the scene as playable given circumstances, focusing on the specified character if supplied. Identify what the dialogue actually establishes and explicitly mark any interpretation or proposed choice as a possibility rather than fact. Never invent definite setting, history, time or relationships. Who: identities and relationships; Where: setting and environment; When: time and immediately preceding events; What: action, objective, obstacles and stakes; Summary: concise practical actor preparation. Use UK English. Each field 1-4 short sentences.' },
          { role: 'user', content: `TITLE: ${title}\nFOCUS: ${focus}\nSCRIPT:\n${script}` }
        ]
      })
    });
    if (!upstream.ok) return respond(502, { error: 'The AI service could not complete the analysis. Please try again.' });
    const data = await upstream.json();
    const analysis = JSON.parse(data.choices?.[0]?.message?.content || '{}');
    const fields = ['Who', 'Where', 'When', 'What', 'Summary'];
    if (!fields.every(k => typeof analysis[k] === 'string')) return respond(502, { error: 'The AI service returned an incomplete analysis. Please try again.' });
    return respond(200, { analysis: Object.fromEntries(fields.map(k => [k, analysis[k]])) });
  } catch {
    return respond(502, { error: 'The AI service could not complete the analysis. Please try again.' });
  }
};
