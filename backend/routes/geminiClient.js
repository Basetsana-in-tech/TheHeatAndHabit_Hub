const GEMINI_DEV_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const VERTEX_EXPRESS_URL =
  'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent';

function extractCandidateText(json) {
  return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

/**
 * Calls Google Gemini using x-goog-api-key first, then falls back to the
 * Vertex AI Express endpoint for AQ.-prefixed Cloud service keys.
 */
export async function callGemini(
  apiKey,
  { systemPrompt, userPrompt, temperature = 0.7, maxOutputTokens = 240 }
) {
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { temperature, maxOutputTokens },
  };

  let lastStatus = 502;

  // 1. Google AI Studio / Gemini Developer API (x-goog-api-key works for both AIza and AQ keys)
  try {
    const devRes = await fetch(GEMINI_DEV_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (devRes.ok) {
      const text = extractCandidateText(await devRes.json());
      if (text) return { ok: true, text };
    } else {
      lastStatus = devRes.status;
    }
  } catch {
    // Fall through to Vertex Express endpoint
  }

  // 2. Vertex AI Express endpoint (for Google Cloud AQ. keys)
  try {
    const vertexRes = await fetch(
      `${VERTEX_EXPRESS_URL}?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (vertexRes.ok) {
      const text = extractCandidateText(await vertexRes.json());
      if (text) return { ok: true, text };
    } else {
      lastStatus = vertexRes.status;
    }
  } catch {
    // Return clean upstream failure
  }

  return { ok: false, status: lastStatus, error: 'Upstream AI call failed' };
}
