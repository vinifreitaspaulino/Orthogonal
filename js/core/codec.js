/**
 * Orthogonal Core — Compact Base64url Profile Codec (100% pure, isomorphic)
 * Format: 1 byte schema version (0x01) + 12 bytes quantized scores (0..200)
 * Total: 13 bytes -> 18 Base64url characters (no padding).
 */

import { DIMENSION_IDS, INTEREST_IDS } from './scoring.js';

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_LOOKUP = new Map();
for (let i = 0; i < B64_ALPHABET.length; i++) {
  B64_LOOKUP.set(B64_ALPHABET[i], i);
}

const SUPPORTED_VERSION = 1;
const BYTE_LENGTH = 13;
const TOKEN_LENGTH = 18;
const TOKEN_REGEX = /^[A-Za-z0-9_-]{18}$/;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

function bytesToBase64Url(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;

    out += B64_ALPHABET[b0 >> 2];
    out += B64_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)];
    if (i + 1 < bytes.length) {
      out += B64_ALPHABET[((b1 & 0x0f) << 2) | (b2 >> 6)];
    }
    if (i + 2 < bytes.length) {
      out += B64_ALPHABET[b2 & 0x3f];
    }
  }
  return out;
}

function base64UrlToBytes(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i += 4) {
    const c0 = B64_LOOKUP.get(str[i]);
    const c1 = B64_LOOKUP.get(str[i + 1]);
    const c2 = i + 2 < str.length ? B64_LOOKUP.get(str[i + 2]) : -1;
    const c3 = i + 3 < str.length ? B64_LOOKUP.get(str[i + 3]) : -1;
    if (c0 === undefined || c1 === undefined || c2 === undefined || c3 === undefined) {
      return null;
    }

    bytes.push((c0 << 2) | (c1 >> 4));
    if (c2 !== -1) {
      bytes.push(((c1 & 0x0f) << 4) | (c2 >> 2));
    }
    if (c3 !== -1) {
      bytes.push(((c2 & 0x03) << 6) | c3);
    }
  }
  return new Uint8Array(bytes);
}

/**
 * Encode 12 dimensions into an 18-character Base64url string.
 * Accepts either flat { D01..D06, E01..E06 } or { interests, styles }.
 */
export function encodeProfile(scores12, version = SUPPORTED_VERSION) {
  const flat = scores12 && scores12.interests && scores12.styles
    ? { ...scores12.interests, ...scores12.styles }
    : (scores12 || {});

  const bytes = new Uint8Array(BYTE_LENGTH);
  bytes[0] = version & 0xff;

  DIMENSION_IDS.forEach((id, idx) => {
    const raw = Number(flat[id]);
    if (INTEREST_IDS.includes(id)) {
      const val = Number.isFinite(raw) ? clamp(raw, 0, 100) : 50;
      bytes[idx + 1] = Math.round(val * 2);
    } else {
      const val = Number.isFinite(raw) ? clamp(raw, -100, 100) : 0;
      bytes[idx + 1] = Math.round(val + 100);
    }
  });

  return bytesToBase64Url(bytes);
}

/**
 * Decode an 18-character Base64url token back into 12 dimensions.
 * Returns null cleanly on any corruption, wrong length, unsupported version or out-of-range byte.
 */
export function decodeProfile(token) {
  if (typeof token !== 'string') return null;
  const trimmed = token.trim();
  if (trimmed.length !== TOKEN_LENGTH || !TOKEN_REGEX.test(trimmed)) return null;

  const bytes = base64UrlToBytes(trimmed);
  if (!bytes || bytes.length !== BYTE_LENGTH) return null;

  const version = bytes[0];
  if (version !== SUPPORTED_VERSION) return null;

  const scores = {};
  for (let i = 0; i < DIMENSION_IDS.length; i++) {
    const q = bytes[i + 1];
    if (q < 0 || q > 200) return null;
    const id = DIMENSION_IDS[i];
    if (INTEREST_IDS.includes(id)) {
      scores[id] = q / 2;
    } else {
      scores[id] = q - 100;
    }
  }

  return { version, scores };
}

/**
 * Extract a valid 18-char token from either a full Orthogonal URL, a query string, or a raw token.
 */
export function extractTokenFromInput(input) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (decodeProfile(trimmed)) return trimmed;

  const match = trimmed.match(/[?&#](?:v|a|b)=([A-Za-z0-9_-]{18})/);
  if (match && decodeProfile(match[1])) {
    return match[1];
  }

  return null;
}
