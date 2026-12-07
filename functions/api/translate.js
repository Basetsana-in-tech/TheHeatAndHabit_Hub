import { handleTranslate } from '../../backend/routes/translate.js';

export async function onRequestPost(context) {
  const body = await context.request.json().catch(() => ({}));

  const out = await handleTranslate(body, context.env);
  return new Response(JSON.stringify(out.body), {
    status: out.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
