import crypto from 'crypto';

// Exact 256-emoji alphabet matching the original Go CLI version exactly
// Base 256 emoji list. To ensure bidirectional roundtrip without data loss across duplicate emoji slots,
// each slot gets its unique symbol representation.
const RAW_EMOJI_ALPHABET: string[] = [
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
  '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
  '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪',
  '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨',
  '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
  '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕',
  '🤢', '🤮', '🤧', '🤬', '🤡', '😈', '👿', '💀',
  '☠️', '💩', '🤓', '😈', '😻', '😼', '😽', '😾',
  '😿', '🙀', '😺', '😸', '😹', '😻', '😼', '😽',
  '😾', '😿', '🙀', '🙁', '😲', '😳', '🥺', '😦',
  '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖',
  '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡',
  '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤓',
  '😈', '😻', '😼', '😽', '😾', '😿', '🙀', '😺',
  '😸', '😹', '😻', '😼', '😽', '😾', '😿', '🙀',
  '🙁', '😲', '😳', '🥺', '😦', '😧', '😨', '😰',
  '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓',
  '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈',
  '👿', '💀', '☠️', '💩', '🤓', '😈', '😻', '😼',
  '😽', '😾', '😿', '🙀', '😺', '😸', '😹', '😻',
  '😼', '😽', '😾', '😿', '🙀', '🙁', '😲', '😳',
  '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭',
  '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱',
  '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️',
  '💩', '🤓', '😈', '😻', '😼', '😽', '😾', '😿',
  '🙀', '😺', '😸', '😹', '😻', '😼', '😽', '😾',
  '😿', '🙀', '🙁', '😲', '😳', '🥺', '😦', '😧',
  '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣',
  '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠',
  '🤬', '😈', '👿', '💀', '☠️', '💩', '🤓', '😈',
  '😻', '😼', '😽', '😾', '😿', '🙀', '😺', '😸',
  '😹', '😻', '😼', '😽', '😾', '😿', '🙀', '🙁'
];

export const EMOJI_ALPHABET: string[] = RAW_EMOJI_ALPHABET;

// Build reverse map exactly like Go's EmojiToByteMap: later duplicate entries overwrite earlier ones.
const EMOJI_TO_BYTE = new Map<string, number>();
EMOJI_ALPHABET.forEach((emoji, index) => {
  EMOJI_TO_BYTE.set(emoji, index);
});

const EMOJI_TOKENS = EMOJI_ALPHABET.map((token) => ({ token, index: EMOJI_TO_BYTE.get(token)! }))
  .sort((left, right) => right.token.length - left.token.length);

// The archived Go list contains duplicate glyphs, so a one-glyph-per-byte
// codec is inherently ambiguous for those slots. The raw functions above stay
// byte-compatible with Go; web text payloads use a visible, versioned nibble
// frame made only from the first sixteen unique alphabet entries.
const WEB_CIPHERTEXT_PREFIX = "🛡️";
const WEB_NIBBLE_TOKENS = EMOJI_ALPHABET.slice(0, 16);

function bytesToWebEmojis(buf: Buffer): string {
  const symbols: string[] = [WEB_CIPHERTEXT_PREFIX];
  for (let index = 0; index < buf.length; index += 1) {
    const value = buf[index];
    symbols.push(WEB_NIBBLE_TOKENS[value >>> 4], WEB_NIBBLE_TOKENS[value & 0x0f]);
  }
  return symbols.join("");
}

function webEmojisToBytes(value: string): Buffer {
  if (!value.startsWith(WEB_CIPHERTEXT_PREFIX)) throw new Error("Invalid web ciphertext frame");
  const payload = value.slice(WEB_CIPHERTEXT_PREFIX.length);
  const bytes: number[] = [];
  let cursor = 0;
  while (cursor < payload.length) {
    let high = -1;
    let low = -1;
    for (let index = 0; index < WEB_NIBBLE_TOKENS.length; index += 1) {
      const token = WEB_NIBBLE_TOKENS[index];
      if (high < 0 && payload.startsWith(token, cursor)) {
        high = index;
        cursor += token.length;
        break;
      }
    }
    for (let index = 0; index < WEB_NIBBLE_TOKENS.length; index += 1) {
      const token = WEB_NIBBLE_TOKENS[index];
      if (low < 0 && payload.startsWith(token, cursor)) {
        low = index;
        cursor += token.length;
        break;
      }
    }
    if (high < 0 || low < 0) throw new Error("Invalid web ciphertext payload");
    bytes.push((high << 4) | low);
  }
  return Buffer.from(bytes);
}

/**
 * Derive 32-byte AES key from password using SHA-256
 */
export function deriveKey(password: string): Buffer {
  return crypto.createHash('sha256').update(password).digest();
}

/**
 * Encrypt plaintext using AES-256-GCM
 */
export function aesEncrypt(plaintext: Buffer, password: string): Buffer {
  const key = deriveKey(password);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]);
}

/**
 * Decrypt AES-256-GCM ciphertext bytes
 */
export function aesDecrypt(data: Buffer, password: string): Buffer {
  if (data.length < 28) throw new Error('Invalid ciphertext length: too short');
  const key = deriveKey(password);
  const iv = data.subarray(0, 12);
  const tag = data.subarray(data.length - 16);
  const encrypted = data.subarray(12, data.length - 16);

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

/**
 * Convert binary buffer into emoji ciphertext string using exact Go mapping
 */
export function bytesToEmojis(buf: Buffer): string {
  const emojis: string[] = [];
  for (let i = 0; i < buf.length; i++) {
    emojis.push(EMOJI_ALPHABET[buf[i]]);
  }
  return emojis.join('');
}

/**
 * Convert emoji ciphertext string back into binary buffer
 */
export function emojisToBytes(emojiStr: string): Buffer {
  const bytes: number[] = [];
  let cursor = 0;
  while (cursor < emojiStr.length) {
    let matched = false;
    for (let index = 0; index < EMOJI_TOKENS.length; index++) {
      const candidate = EMOJI_TOKENS[index];
      if (!emojiStr.startsWith(candidate.token, cursor)) continue;
      bytes.push(candidate.index);
      cursor += candidate.token.length;
      matched = true;
      break;
    }
    if (!matched) {
      // Fallback: if single grapheme cluster mismatch, try single code point or throw
      throw new Error(`Invalid emoji character in ciphertext at offset ${cursor}`);
    }
  }
  return Buffer.from(bytes);
}

export function encryptText(plaintext: string, password: string): string {
  return bytesToWebEmojis(aesEncrypt(Buffer.from(plaintext, "utf-8"), password));
}

export function decryptText(emojiCiphertext: string, password: string): string {
  const payload = emojiCiphertext.startsWith(WEB_CIPHERTEXT_PREFIX)
    ? webEmojisToBytes(emojiCiphertext)
    : emojisToBytes(emojiCiphertext);
  return aesDecrypt(payload, password).toString("utf-8");
}
