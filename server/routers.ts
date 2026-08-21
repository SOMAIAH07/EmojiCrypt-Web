import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { aesDecrypt, aesEncrypt, decryptText, encryptText } from "./crypto";
import { createEncryptedFile, getEncryptedFileForUser, getHistory, getStats, getUserById, recordActivity } from "./db";
import { storageGetSignedUrl, storagePut } from "./storage";

const ALLOWED_FILES = {
  ".txt": { fileType: "txt", mimeTypes: ["text/plain"] },
  ".pdf": { fileType: "pdf", mimeTypes: ["application/pdf"] },
  ".docx": { fileType: "docx", mimeTypes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"] },
  ".png": { fileType: "png", mimeTypes: ["image/png"] },
  ".jpg": { fileType: "jpg", mimeTypes: ["image/jpeg", "image/jpg"] },
  ".jpeg": { fileType: "jpg", mimeTypes: ["image/jpeg", "image/jpg"] },
  ".zip": { fileType: "zip", mimeTypes: ["application/zip", "application/x-zip-compressed"] },
} as const;

function requireUserId(user: { id: number } | null | undefined) {
  if (!user?.id) throw new TRPCError({ code: "UNAUTHORIZED", message: "Authentication required" });
  return user.id;
}

export function validateFile(filename: string, mimeType: string) {
  const extension = filename.slice(filename.lastIndexOf(".")).toLowerCase();
  const definition = ALLOWED_FILES[extension as keyof typeof ALLOWED_FILES];
  if (!definition || !definition.mimeTypes.includes(mimeType as never)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Only TXT, PDF, DOCX, PNG, JPG, and ZIP files are supported." });
  }
  return definition;
}

function decodeBase64(value: string) {
  if (!value || value.length > 45_000_000) throw new TRPCError({ code: "BAD_REQUEST", message: "File is missing or exceeds the upload limit." });
  try {
    return Buffer.from(value, "base64");
  } catch {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid file encoding." });
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  encryption: router({
    encryptText: protectedProcedure.input(z.object({ plaintext: z.string().min(1).max(500_000), password: z.string().min(1).max(1_000) })).mutation(async ({ input, ctx }) => {
      const userId = requireUserId(ctx.user);
      const ciphertext = encryptText(input.plaintext, input.password);
      await recordActivity({ userId, actionType: "encrypt_text", details: `Encrypted ${input.plaintext.length.toLocaleString()} characters` }, "totalEncrypted");
      return { ciphertext };
    }),
    decryptText: protectedProcedure.input(z.object({ ciphertext: z.string().min(1).max(1_000_000), password: z.string().min(1).max(1_000) })).mutation(async ({ input, ctx }) => {
      const userId = requireUserId(ctx.user);
      try {
        const plaintext = decryptText(input.ciphertext, input.password);
        await recordActivity({ userId, actionType: "decrypt_text", details: `Decrypted ${plaintext.length.toLocaleString()} characters` }, "totalDecrypted");
        return { plaintext };
      } catch {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Unable to decrypt. Check the emoji payload and password." });
      }
    }),
  }),
  files: router({
    encrypt: protectedProcedure.input(z.object({ filename: z.string().min(1).max(255), mimeType: z.string().min(1).max(128), contentBase64: z.string().min(1), password: z.string().min(1).max(1_000) })).mutation(async ({ input, ctx }) => {
      const userId = requireUserId(ctx.user);
      const definition = validateFile(input.filename, input.mimeType);
      const plaintext = decodeBase64(input.contentBase64);
      const encrypted = aesEncrypt(plaintext, input.password);
      const key = `emojicrypt/${userId}/${Date.now()}-${input.filename}.emojicrypt`;
      const uploaded = await storagePut(key, encrypted, "application/octet-stream");
      const fileId = await createEncryptedFile({ userId, filename: input.filename, fileType: definition.fileType, storageKey: uploaded.key, fileSize: encrypted.length });
      await recordActivity({ userId, actionType: "encrypt_file", details: `Encrypted ${input.filename}` }, "filesEncrypted");
      return { fileId, filename: input.filename, storageKey: uploaded.key };
    }),
    decrypt: protectedProcedure.input(z.object({ fileId: z.number().int().positive(), password: z.string().min(1).max(1_000) })).mutation(async ({ input, ctx }) => {
      const userId = requireUserId(ctx.user);
      const file = await getEncryptedFileForUser(input.fileId, userId);
      if (!file) throw new TRPCError({ code: "NOT_FOUND", message: "Encrypted file not found." });
      try {
        const signedUrl = await storageGetSignedUrl(file.storageKey);
        const response = await fetch(signedUrl);
        if (!response.ok) throw new Error("storage download failed");
        const encrypted = Buffer.from(await response.arrayBuffer());
        const plaintext = aesDecrypt(encrypted, input.password);
        await recordActivity({ userId, actionType: "decrypt_file", details: `Decrypted ${file.filename}` }, "filesDecrypted");
        return { filename: file.filename, contentBase64: plaintext.toString("base64") };
      } catch {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Unable to decrypt this file. Check the password." });
      }
    }),
  }),
  dashboard: router({
    stats: protectedProcedure.query(({ ctx }) => getStats(requireUserId(ctx.user))),
  }),
  history: router({
    list: protectedProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(12) })).query(({ input, ctx }) => getHistory(requireUserId(ctx.user), input.limit)),
  }),
  profile: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const userId = requireUserId(ctx.user);
      const profile = await getUserById(userId);
      const source = profile ?? ctx.user;
      if (!source) throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found." });
      return { id: source.id, name: source.name, email: source.email, createdAt: source.createdAt, lastSignedIn: source.lastSignedIn };
    }),
  }),
});

export type AppRouter = typeof appRouter;
