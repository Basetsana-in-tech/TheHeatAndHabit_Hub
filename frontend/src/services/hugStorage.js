import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_SENT_KEY = 'thh_sent_checkups_v3';
const EXPIRY_MS = 48 * 60 * 60 * 1000; // 48 hours

function readLocalSent() {
  try {
    const raw = localStorage.getItem(LOCAL_SENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const now = Date.now();
    const fresh = parsed.filter(
      (item) => !item.expires_at || new Date(item.expires_at).getTime() > now
    );
    if (fresh.length !== parsed.length) {
      localStorage.setItem(LOCAL_SENT_KEY, JSON.stringify(fresh));
    }
    return fresh;
  } catch {
    return [];
  }
}

function writeLocalSent(items) {
  try {
    localStorage.setItem(LOCAL_SENT_KEY, JSON.stringify(items.slice(0, 15)));
  } catch {
    // Ignore storage quota errors
  }
}

function cleanNamePart(name, fallback) {
  const cleaned = (name || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '')
    .slice(0, 18);
  return cleaned || fallback;
}

function makeShortCode(len = 6) {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

/**
 * Formats a warm, human-readable unique slug like:
 * Rea-weatherpal-to-Ole-xtheheatandhabit-7x2k9p
 */
export function buildFriendlySlug(senderName, recipientName) {
  const from = cleanNamePart(senderName, 'Friend');
  const to = cleanNamePart(recipientName, 'LovedOne');
  const code = makeShortCode(8);
  return `${from}-weatherpal-to-${to}-xtheheatandhabit-${code}`;
}

export function parseFriendlySlug(rawPathOrSlug) {
  const slug = (rawPathOrSlug || '').replace(/^\/+|\/+$/g, '').trim();
  const match = slug.match(
    /^([a-zA-Z0-9]+)-weatherpal-to-([a-zA-Z0-9]+)-xtheheatandhabit-([a-zA-Z0-9]+)$/
  );
  if (!match) return null;
  return {
    slug,
    sender_name: match[1],
    recipient_name: match[2],
    code: match[3],
  };
}

export function buildHugShareUrl(slug) {
  return `${window.location.origin}/${encodeURIComponent(slug)}`;
}

/**
 * Creates a friendly Weather Pal link (/Rea-weatherpal-to-Ole-xtheheatandhabit-xxxxxx).
 * - Supabase stores ONLY slug, message, language & 48h expiry (no names or locations in DB).
 * - Falls back to local browser storage when Supabase env vars are not configured.
 */
export async function saveHugMessage({
  senderName,
  recipientName,
  location,
  language,
  message,
}) {
  const slug = buildFriendlySlug(senderName, recipientName);
  const cleanMsg = message.trim().slice(0, 500);
  const cleanLang = language || 'English';
  const expiresAt = new Date(Date.now() + EXPIRY_MS).toISOString();
  let storageMode = 'local';

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('hug_links').insert([
      {
        slug,
        message: cleanMsg,
        language: cleanLang,
        expires_at: expiresAt,
      },
    ]);
    if (!error) {
      storageMode = 'supabase';
    }
  }

  const record = {
    id: slug,
    slug,
    sender_name: (senderName || '').trim() || 'Friend',
    recipient_name: (recipientName || '').trim() || 'Loved one',
    location: (location || '').trim() || 'South Africa',
    language: cleanLang,
    message: cleanMsg,
    opened_at: null,
    hugged_back: false,
    hugged_back_at: null,
    created_at: new Date().toISOString(),
    expires_at: expiresAt,
  };

  const next = [record, ...readLocalSent().filter((r) => r.slug !== slug)];
  writeLocalSent(next);

  return {
    record,
    slug,
    shareUrl: buildHugShareUrl(slug),
    storageMode,
  };
}

export async function fetchHugMessage(slug) {
  if (!slug) return null;
  const parsed = parseFriendlySlug(slug);
  const localHit = readLocalSent().find((m) => m.slug === slug);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_hug_by_slug', { p_slug: slug });
    const row = Array.isArray(data) ? data[0] : data;
    if (!error && row) {
      return {
        slug: row.slug,
        sender_name: localHit?.sender_name || parsed?.sender_name || 'Friend',
        recipient_name: localHit?.recipient_name || parsed?.recipient_name || 'Loved one',
        language: row.language || 'English',
        message: row.message,
        opened_at: row.opened_at,
        hugged_back: row.hugged_back,
        hugged_back_at: row.hugged_back_at,
      };
    }
  }

  if (localHit) return localHit;
  return null;
}

export async function markHugOpened(slug) {
  if (!slug) return;
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('mark_hug_opened', { p_slug: slug });
  }

  const updated = readLocalSent().map((m) =>
    m.slug === slug && !m.opened_at ? { ...m, opened_at: now } : m
  );
  writeLocalSent(updated);
}

export async function sendHugBack(slug) {
  if (!slug) return null;
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('send_hug_back', { p_slug: slug });
  }

  const updated = readLocalSent().map((m) =>
    m.slug === slug
      ? { ...m, hugged_back: true, hugged_back_at: now, opened_at: m.opened_at || now }
      : m
  );
  writeLocalSent(updated);
  return { hugged_back: true, hugged_back_at: now, opened_at: now };
}

export async function listRecentCheckups(limit = 5) {
  const mine = readLocalSent().slice(0, limit);
  if (!mine.length || !isSupabaseConfigured || !supabase) {
    return mine;
  }

  const slugs = mine.map((m) => m.slug);
  const { data } = await supabase.rpc('get_hug_statuses', { p_slugs: slugs });
  if (!Array.isArray(data) || !data.length) return mine;

  const bySlug = new Map(data.map((r) => [r.slug, r]));
  return mine.map((item) => {
    const live = bySlug.get(item.slug);
    return live
      ? {
          ...item,
          opened_at: live.opened_at ?? item.opened_at,
          hugged_back: live.hugged_back ?? item.hugged_back,
          hugged_back_at: live.hugged_back_at ?? item.hugged_back_at,
        }
      : item;
  });
}
