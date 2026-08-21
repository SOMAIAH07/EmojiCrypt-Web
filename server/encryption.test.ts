import { describe, expect, it } from "vitest";
import { EMOJI_ALPHABET, aesDecrypt, aesEncrypt, bytesToEmojis, decryptText, encryptText, emojisToBytes } from "./crypto";

const EXPECTED_GO_ALPHABET = [
  "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰",
  "😘", "😗", "😚", "😙", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨",
  "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "🤥", "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕",
  "🤢", "🤮", "🤧", "🤬", "🤡", "😈", "👿", "💀", "☠️", "💩", "🤓", "😈", "😻", "😼", "😽", "😾",
  "😿", "🙀", "😺", "😸", "😹", "😻", "😼", "😽", "😾", "😿", "🙀", "🙁", "😲", "😳", "🥺", "😦",
  "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡",
  "😠", "🤬", "😈", "👿", "💀", "☠️", "💩", "🤓", "😈", "😻", "😼", "😽", "😾", "😿", "🙀", "😺",
  "😸", "😹", "😻", "😼", "😽", "😾", "😿", "🙀", "🙁", "😲", "😳", "🥺", "😦", "😧", "😨", "😰",
  "😥", "😢", "😭", "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈",
  "👿", "💀", "☠️", "💩", "🤓", "😈", "😻", "😼", "😽", "😾", "😿", "🙀", "😺", "😸", "😹", "😻",
  "😼", "😽", "😾", "😿", "🙀", "🙁", "😲", "😳", "🥺", "😦", "😧", "😨", "😰", "😥", "😢", "😭",
  "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈", "👿", "💀", "☠️",
  "💩", "🤓", "😈", "😻", "😼", "😽", "😾", "😿", "🙀", "😺", "😸", "😹", "😻", "😼", "😽", "😾",
  "😿", "🙀", "🙁", "😲", "😳", "🥺", "😦", "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣",
  "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈", "👿", "💀", "☠️", "💩", "🤓", "😈",
  "😻", "😼", "😽", "😾", "😿", "🙀", "😺", "😸", "😹", "😻", "😼", "😽", "😾", "😿", "🙀", "🙁",
];

describe("encryption contract", () => {
  it("matches the complete original Go CLI emoji array exactly", () => {
    expect(EMOJI_ALPHABET).toEqual(EXPECTED_GO_ALPHABET);
  });

  it("keeps raw byte mapping compatible with Go's duplicate-overwrite decoder", () => {
    expect(EMOJI_ALPHABET).toHaveLength(256);
    expect(bytesToEmojis(Buffer.from([0, 1, 2, 255]))).toBe(`${EMOJI_ALPHABET[0]}${EMOJI_ALPHABET[1]}${EMOJI_ALPHABET[2]}${EMOJI_ALPHABET[255]}`);
    expect(emojisToBytes(bytesToEmojis(Buffer.from([0, 1, 2, 255])))).toEqual(Buffer.from([0, 1, 2, 255]));
  });

  it("matches Go's later-index overwrite behavior for duplicate glyphs", () => {
    const duplicate = "😈";
    const lastIndex = EXPECTED_GO_ALPHABET.lastIndexOf(duplicate);
    expect(lastIndex).toBeGreaterThan(0);
    expect(emojisToBytes(duplicate)).toEqual(Buffer.from([lastIndex]));
    expect(emojisToBytes(bytesToEmojis(Buffer.from([lastIndex])))).toEqual(Buffer.from([lastIndex]));
  });

  it("keeps web text framing reversible even when raw glyphs are duplicated", () => {
    const message = "duplicate glyph safety";
    const framed = encryptText(message, "frame-password");
    expect(framed.startsWith("🛡️")).toBe(true);
    expect(decryptText(framed, "frame-password")).toBe(message);
  });

  it("uses authenticated AES-256-GCM bytes with a fresh nonce", () => {
    const source = Buffer.from("server-side secret", "utf8");
    const first = aesEncrypt(source, "passphrase");
    const second = aesEncrypt(source, "passphrase");
    expect(first).not.toEqual(second);
    expect(aesDecrypt(first, "passphrase")).toEqual(source);
    expect(aesDecrypt(second, "passphrase")).toEqual(source);
  });

  it("round-trips Unicode text through the versioned web frame", () => {
    const message = "Private packet: 東京 🚀 / no client-side crypto";
    const ciphertext = encryptText(message, "correct horse battery staple");
    expect(ciphertext.startsWith("🛡️")).toBe(true);
    expect(decryptText(ciphertext, "correct horse battery staple")).toBe(message);
  });
});
