import { afterEach, describe, expect, it, vi } from "vitest";

const { uploaded, savedFiles } = vi.hoisted(() => ({
  uploaded: new Map<string, Buffer>(),
  savedFiles: new Map<number, { userId: number; filename: string; storageKey: string }>(),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn(async (key: string, data: Buffer | Uint8Array) => {
    const stored = Buffer.from(data);
    uploaded.set(key, stored);
    return { key, url: `/manus-storage/${key}` };
  }),
  storageGetSignedUrl: vi.fn(async (key: string) => `https://storage.test/${encodeURIComponent(key)}`),
}));

vi.mock("./db", () => ({
  createEncryptedFile: vi.fn(async (file: { userId: number; filename: string; storageKey: string }) => {
    const fileId = savedFiles.size + 1;
    savedFiles.set(fileId, file);
    return fileId;
  }),
  getEncryptedFileForUser: vi.fn(async (fileId: number, userId: number) => {
    const file = savedFiles.get(fileId);
    return file?.userId === userId ? file : undefined;
  }),
  getHistory: vi.fn(async () => []),
  getStats: vi.fn(async () => ({ totalEncrypted: 0, totalDecrypted: 0, filesEncrypted: 0, filesDecrypted: 0 })),
  getUserById: vi.fn(async () => undefined),
  recordActivity: vi.fn(async () => undefined),
}));

import { appRouter } from "./routers";
import { encryptText } from "./crypto";
import type { TrpcContext } from "./_core/context";

const user = {
  id: 41,
  openId: "integration-user",
  name: "Integration Operator",
  email: "operator@example.com",
  loginMethod: "manus",
  role: "user" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

function createContext(): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("EmojiCrypt app procedures", () => {
  afterEach(() => {
    uploaded.clear();
    savedFiles.clear();
    vi.restoreAllMocks();
  });

  it("encrypts and decrypts text through the protected router", async () => {
    const caller = appRouter.createCaller(createContext());
    const encrypted = await caller.encryption.encryptText({ plaintext: "integration payload", password: "test-password" });
    expect(encrypted.ciphertext).toBeTruthy();
    const decrypted = await caller.encryption.decryptText({ ciphertext: encrypted.ciphertext, password: "test-password" });
    expect(decrypted.plaintext).toBe("integration payload");
  });

  it("rejects an incorrect password through the protected router", async () => {
    const caller = appRouter.createCaller(createContext());
    const ciphertext = encryptText("protected", "right-password");
    await expect(caller.encryption.decryptText({ ciphertext, password: "wrong-password" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("encrypts and decrypts a supported file through mocked S3 storage", async () => {
    const caller = appRouter.createCaller(createContext());
    const originalFetch = globalThis.fetch;
    const source = Buffer.from("plain TXT artifact", "utf8");
    const encrypted = await caller.files.encrypt({ filename: "artifact.txt", mimeType: "text/plain", contentBase64: source.toString("base64"), password: "file-password" });
    expect(encrypted.fileId).toBeGreaterThan(0);
    expect(uploaded.size).toBe(1);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const key = decodeURIComponent(new URL(String(input)).pathname.split("/").pop() ?? "");
      return new Response(uploaded.get(key));
    });

    const restored = await caller.files.decrypt({ fileId: encrypted.fileId, password: "file-password" });
    expect(restored.filename).toBe("artifact.txt");
    expect(Buffer.from(restored.contentBase64, "base64")).toEqual(source);
    globalThis.fetch = originalFetch;
  });

  it("rejects unsupported files before storage", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.files.encrypt({ filename: "malware.js", mimeType: "text/javascript", contentBase64: Buffer.from("no").toString("base64"), password: "password" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(uploaded.size).toBe(0);
  });

  it("returns user-scoped dashboard, history, and profile data", async () => {
    const caller = appRouter.createCaller(createContext());
    const [stats, history, profile] = await Promise.all([
      caller.dashboard.stats(),
      caller.history.list({ limit: 5 }),
      caller.profile.get(),
    ]);
    expect(stats).toMatchObject({ totalEncrypted: expect.any(Number), totalDecrypted: expect.any(Number) });
    expect(history.length).toBeLessThanOrEqual(5);
    expect(profile).toMatchObject({ id: user.id, email: user.email });
  });
});
