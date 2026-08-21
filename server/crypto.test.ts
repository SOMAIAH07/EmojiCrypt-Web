import { describe, it, expect } from 'vitest';
import { encryptText, decryptText, bytesToEmojis, emojisToBytes, EMOJI_ALPHABET } from './crypto';

describe('EmojiCrypt Server Crypto (Go Compatible)', () => {
  it('has exactly 256 emojis in alphabet', () => {
    expect(EMOJI_ALPHABET.length).toBe(256);
  });

  it('correctly encrypts and decrypts text roundtrip', () => {
    const message = 'Cyberpunk Security Protocol Alpha 🚀🔒';
    const password = 'SecurePassword!987';

    const emojiCipher = encryptText(message, password);
    expect(emojiCipher.length).toBeGreaterThan(0);

    const decrypted = decryptText(emojiCipher, password);
    expect(decrypted).toBe(message);
  });

  it('fails decryption with wrong password', () => {
    const message = 'Classified Dossier';
    const emojiCipher = encryptText(message, 'CorrectKey');

    expect(() => decryptText(emojiCipher, 'IncorrectKey')).toThrow();
  });
});
