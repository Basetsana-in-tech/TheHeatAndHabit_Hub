const ALLOWED_LANGUAGES = new Set([
  'isiXhosa',
  'English',
  'isiZulu',
  'Sesotho',
  'Setswana',
  'Afrikaans',
  'Sepedi',
  'Xitsonga',
  'Tshivenda',
  'siSwati',
  'isiNdebele',
]);

export async function handleAiMessage(body = {}, env = {}) {
  const geminiKey = env.GEMINI_API_KEY;
  if (!geminiKey) {
    return { status: 503, body: { error: 'AI service not configured on server' } };
  }

  const recipient = String(body.recipientName || 'Friend').slice(0, 40);
  const sender = String(body.senderName || '').slice(0, 40);
  const location = String(body.location || 'South Africa').slice(0, 80);
  const weatherLabel = String(body.weatherLabel || 'Warm').slice(0, 40);
  const weatherDetail = String(body.weatherDetail || '').slice(0, 120);
  const precaution = String(body.precaution || '').slice(0, 160);
  const language = ALLOWED_LANGUAGES.has(body.language) ? body.language : 'English';
  const tone = ['Warm', 'Short'].includes(body.tone) ? body.tone : 'Warm';
  const extra = String(body.extraNote || '').slice(0, 160);

  const prompt = [
    `Write one short, caring check-up message (2-3 sentences max, no hashtags) from a loved one in South Africa.`,
    `Recipient: ${recipient}`,
    sender ? `Sender: ${sender}` : '',
    `Location: ${location}`,
    `Weather: ${weatherLabel} (${weatherDetail})`,
    precaution ? `Safety precaution to include naturally: ${precaution}` : '',
    `Target Language: ${language} (write the ENTIRE message in ${language})`,
    `Tone: ${tone}`,
    extra ? `Translate and weave in this note naturally in ${language}: "${extra}"` : '',
    `Output ONLY the final message text in ${language}.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 220 },
        }),
      }
    );

    if (!apiRes.ok) {
      return { status: 502, body: { error: 'Upstream AI call failed' } };
    }

    const json = await apiRes.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      return { status: 502, body: { error: 'Empty AI response' } };
    }

    return { status: 200, body: { text, source: `Google Gemini API (${language})` } };
  } catch {
    return { status: 500, body: { error: 'Server error' } };
  }
}
