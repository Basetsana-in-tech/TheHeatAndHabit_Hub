const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'];
const GEMINI_DEV_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const VERTEX_EXPRESS_BASE = 'https://aiplatform.googleapis.com/v1/publishers/google/models';
const RETRYABLE_STATUSES = new Set([404, 429, 500, 502, 503]);

function extractCandidateText(json) {
  const parts = json?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();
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
 * Calls Google Gemini (preferring gemini-2.5-flash for strong SA language grammar,
 * with generous token budget so thinking tokens never truncate the output).
 */
export async function callGemini(
  apiKey,
  { systemPrompt, userPrompt, temperature = 0.5, maxOutputTokens = 1200 }
) {
  const safeMaxTokens = Math.max(maxOutputTokens, 1024);
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { temperature, maxOutputTokens: safeMaxTokens },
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
        if (!RETRYABLE_STATUSES.has(devRes.status)) break;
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
        if (!RETRYABLE_STATUSES.has(vertexRes.status)) break;
      }
    } catch {
      // Return clean upstream failure
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail, error: 'Upstream AI call failed' };
}
