import { API_BASE_URL } from '../api/httpClient';

/** Friend codes are 8 chars from an unambiguous alphabet (no 0/1/I/O). */
const FRIEND_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/;

export function normalizeInviteCode(raw: string): string | null {
  const compact = raw.replace(/[-\s]/g, '').toUpperCase();
  return FRIEND_CODE_PATTERN.test(compact) ? compact : null;
}

/** Accepts `manabu://invite/<code>` and `https://<host>/invite/<code>`; anything else is not an invite. */
export function parseInviteLink(url: string): string | null {
  const match = /^(?:manabu:\/\/|https:\/\/[^/]+\/)invite\/([^/?#]+)/i.exec(url.trim());
  if (!match) return null;
  try {
    return normalizeInviteCode(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}

export function buildInviteLink(friendCode: string): string {
  const code = normalizeInviteCode(friendCode);
  if (!code) throw new Error('Invalid friend code');
  return `${API_BASE_URL}/invite/${code}`;
}

export function buildInviteShareMessage(friendCode: string): string {
  return `Study Japanese with me on Manabu! Add me as a friend: ${buildInviteLink(friendCode)}`;
}

export function privacyPolicyUrl(): string {
  return `${API_BASE_URL}/privacy`;
}
