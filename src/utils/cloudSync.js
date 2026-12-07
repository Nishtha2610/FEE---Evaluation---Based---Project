// ==========================================
// CROSS-TAB & ACCOUNT-KEYED CLOUD SYNC UTILITY
// ==========================================

const CHANNEL_NAME = 'queens_kitchen_live_sync_v1';
const CLOUD_ACCOUNTS_KEY = 'qk_cloud_accounts_v1';

let broadcastChannel = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  }
} catch {
  broadcastChannel = null;
}

/**
 * Normalizes a guest credential key from phone/country code.
 */
export function buildAccountSyncKey(countryCode = '+91', phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  return `${countryCode}_${digits}`;
}

/**
 * Saves an account-keyed snapshot (profile, favorites, carts, orderHistory)
 * locally and optionally pushes to VITE_SYNC_API_URL if configured.
 */
export async function saveAccountSyncSnapshot(accountKey, snapshot) {
  if (!accountKey) return;
  try {
    const raw = localStorage.getItem(CLOUD_ACCOUNTS_KEY);
    const store = raw ? JSON.parse(raw) : {};
    store[accountKey] = {
      ...snapshot,
      updatedAt: Date.now()
    };
    localStorage.setItem(CLOUD_ACCOUNTS_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('Failed to save account snapshot:', err);
  }

  // Optional remote cloud endpoint if configured in .env
  const remoteBase = import.meta?.env?.VITE_SYNC_API_URL;
  if (remoteBase) {
    try {
      await fetch(`${remoteBase.replace(/\/$/, '')}/accounts/${encodeURIComponent(accountKey)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...snapshot, updatedAt: Date.now() })
      });
    } catch {
      // Graceful fallback to local store
    }
  }
}

/**
 * Fetches an account snapshot by phone key (from remote if configured, else local cloud registry).
 */
export async function fetchAccountSyncSnapshot(accountKey) {
  if (!accountKey) return null;

  const remoteBase = import.meta?.env?.VITE_SYNC_API_URL;
  if (remoteBase) {
    try {
      const res = await fetch(`${remoteBase.replace(/\/$/, '')}/accounts/${encodeURIComponent(accountKey)}.json`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.guest) return data;
      }
    } catch {
      // fallback below
    }
  }

  try {
    const raw = localStorage.getItem(CLOUD_ACCOUNTS_KEY);
    const store = raw ? JSON.parse(raw) : {};
    return store[accountKey] || null;
  } catch {
    return null;
  }
}

/**
 * Broadcasts live state updates across open tabs/windows on the same device.
 */
export function broadcastSyncEvent(type, payload) {
  if (!broadcastChannel) return;
  try {
    broadcastChannel.postMessage({ type, payload, ts: Date.now() });
  } catch {
    // ignore
  }
}

export function subscribeSyncEvents(handler) {
  if (!broadcastChannel) return () => {};
  const listener = (event) => {
    if (event?.data) handler(event.data);
  };
  broadcastChannel.addEventListener('message', listener);
  return () => broadcastChannel.removeEventListener('message', listener);
}

/**
 * Builds a shareable cross-device Sync URL (?sync=base64) so a guest on laptop
 * can open the exact same synced session & order history on their phone.
 */
export function buildCrossDeviceSyncUrl(guest, favorites = [], orderHistory = []) {
  try {
    const minimal = {
      g: guest,
      f: favorites,
      h: orderHistory.slice(0, 15)
    };
    const json = JSON.stringify(minimal);
    const encoded = btoa(unescape(encodeURIComponent(json)));
    return `${window.location.origin}/?sync=${encodeURIComponent(encoded)}`;
  } catch {
    return window.location.origin;
  }
}

export function parseCrossDeviceSyncParam(searchString) {
  try {
    const params = new URLSearchParams(searchString);
    const raw = params.get('sync');
    if (!raw) return null;
    const json = decodeURIComponent(escape(atob(decodeURIComponent(raw))));
    const parsed = JSON.parse(json);
    if (parsed && parsed.g) return parsed;
    return null;
  } catch {
    return null;
  }
}
