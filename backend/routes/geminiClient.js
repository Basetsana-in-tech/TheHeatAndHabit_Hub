const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const GEMINI_DEV_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const VERTEX_EXPRESS_BASE = 'https://aiplatform.googleapis.com/v1/publishers/google/models';

function extractCandidateText(json) {
  return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

async function readErrorDetail(res) {
  try {
    const json = await res.json();
    return String(json?.error?.message || '').slice(0, 180);
  } catch {
    return '';
  }
}

/**
 * Calls Google Gemini (preferring gemini-3.5-flash-lite) using x-goog-api-key first,
 * falling back to Vertex AI Express for Cloud-bound AQ. keys if needed.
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
  let lastDetail = '';

  for (const model of GEMINI_MODELS) {
    try {
      const devRes = await fetch(`${GEMINI_DEV_BASE}/${model}:generateContent`, {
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
        lastDetail = await readErrorDetail(devRes);
        if (devRes.status !== 404) break;
      }
    } catch {
      // Try next model or fallback
    }
  }

  for (const model of GEMINI_MODELS) {
    try {
      const vertexRes = await fetch(
        `${VERTEX_EXPRESS_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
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
        const vDetail = await readErrorDetail(vertexRes);
        if (!lastDetail) {
          lastStatus = vertexRes.status;
          lastDetail = vDetail;
        }
        if (vertexRes.status !== 404) break;
      }
    } catch {
      // Return clean upstream failure
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail, error: 'Upstream AI call failed' };
}
