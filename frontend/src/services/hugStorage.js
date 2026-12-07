import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_SENT_KEY = 'thh_sent_checkups_v2';
const EXPIRY_MS = 48 * 60 * 60 * 1000; // 48 hours

function readLocalSent() {
  try {
    const raw = localStorage.getItem(LOCAL_SENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const now = Date.now();
    // Auto-prune checkups older than 48h from browser storage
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

function makeUuidFallback() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `hug_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// URL-safe UTF-8 Base64 encoding so messages travel inside the URL #hash (never sent to servers or stored in DB)
export function encodeHugHash(payload) {
  try {
    const compact = JSON.stringify({
      s: payload.sender_name,
      r: payload.recipient_name,
      l: payload.location,
      g: payload.language,
      m: payload.message,
    });
    const bytes = new TextEncoder().encode(compact);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeHugHash(hashStr) {
  try {
    const raw = (hashStr || '').replace(/^#?h=/, '').trim();
    if (!raw) return null;
    let base64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed?.m) return null;
    return {
      sender_name: parsed.s || 'Someone who cares',
      recipient_name: parsed.r || 'Friend',
      location: parsed.l || 'South Africa',
      language: parsed.g || 'English',
      message: parsed.m,
    };
  } catch {
    return null;
  }
}

export function buildHugShareUrl(id, hashToken) {
  const base = `${window.location.origin}/?hug=${encodeURIComponent(id)}`;
  return hashToken ? `${base}#h=${hashToken}` : base;
}

/**
 * Privacy-first save:
 * - Message text, names & location stay inside the URL fragment (#h=...) and sender's own localStorage (48h TTL).
 * - Supabase stores ONLY an anonymous receipt UUID + opened/hugged_back booleans (no personal data!).
 */
export async function saveHugMessage({
  senderName,
  recipientName,
  location,
  language,
  message,
}) {
  const cleanPayload = {
    sender_name: (senderName || '').trim().slice(0, 40) || 'Someone who cares',
    recipient_name: (recipientName || '').trim().slice(0, 40) || 'Friend',
    location: (location || '').trim().slice(0, 80) || 'South Africa',
    language: language || 'English',
    message: message.trim().slice(0, 450),
  };

  const hashToken = encodeHugHash(cleanPayload);
  let receiptId = makeUuidFallback();
  let storageMode = 'stateless';
  const expiresAt = new Date(Date.now() + EXPIRY_MS).toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('hug_receipts')
      .insert([{ expires_at: expiresAt }])
      .select('id, opened_at, hugged_back, hugged_back_at, created_at, expires_at')
      .single();

    if (!error && data?.id) {
      receiptId = data.id;
      storageMode = 'supabase_receipt';
    }
  }

  const record = {
    id: receiptId,
    ...cleanPayload,
    hashToken,
    opened_at: null,
    hugged_back: false,
    hugged_back_at: null,
    created_at: new Date().toISOString(),
    expires_at: expiresAt,
  };

  const next = [record, ...readLocalSent().filter((r) => r.id !== record.id)];
  writeLocalSent(next);

  return {
    record,
    hashToken,
    shareUrl: buildHugShareUrl(receiptId, hashToken),
    storageMode,
  };
}

/**
 * Loads a hug link from its URL #hash (or sender's own local history) and checks anonymous receipt status in Supabase.
 */
export async function fetchHugMessage(id, hashStr = '') {
  const decoded = decodeHugHash(hashStr);
  const localHit = id ? readLocalSent().find((m) => m.id === id) : null;

  let receiptStatus = null;
  if (id && isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('hug_receipts')
      .select('id, opened_at, hugged_back, hugged_back_at')
      .eq('id', id)
      .maybeSingle();
    if (data) receiptStatus = data;
  }

  const content = decoded || localHit;
  if (!content) return null;

  return {
    id: id || localHit?.id || 'stateless',
    sender_name: content.sender_name,
    recipient_name: content.recipient_name,
    location: content.location,
    language: content.language,
    message: content.message,
    opened_at: receiptStatus?.opened_at ?? localHit?.opened_at ?? null,
    hugged_back: receiptStatus?.hugged_back ?? localHit?.hugged_back ?? false,
    hugged_back_at: receiptStatus?.hugged_back_at ?? localHit?.hugged_back_at ?? null,
  };
}

export async function markHugOpened(id) {
  if (!id) return;
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('mark_hug_opened', { receipt_id: id });
  }

  const updated = readLocalSent().map((m) =>
    m.id === id && !m.opened_at ? { ...m, opened_at: now } : m
  );
  writeLocalSent(updated);
}

export async function sendHugBack(id) {
  if (!id) return null;
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('send_hug_back', { receipt_id: id });
  }

  const updated = readLocalSent().map((m) =>
    m.id === id ? { ...m, hugged_back: true, hugged_back_at: now, opened_at: m.opened_at || now } : m
  );
  writeLocalSent(updated);
  return { hugged_back: true, hugged_back_at: now, opened_at: now };
}

/**
 * Lists ONLY the check-ins sent from this browser (never querying other users' rows),
 * refreshing anonymous opened/hugged_back statuses from Supabase if configured.
 */
export async function listRecentCheckups(limit = 5) {
  const mine = readLocalSent().slice(0, limit);
  if (!mine.length || !isSupabaseConfigured || !supabase) {
    return mine;
  }

  const ids = mine.map((m) => m.id);
  const { data } = await supabase
    .from('hug_receipts')
    .select('id, opened_at, hugged_back, hugged_back_at')
    .in('id', ids);

  if (!data?.length) return mine;

  const byId = new Map(data.map((r) => [r.id, r]));
  return mine.map((item) => {
    const live = byId.get(item.id);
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
