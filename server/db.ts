import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { encryptedFiles, history, InsertEncryptedFile, InsertHistoryItem, InsertUser, users, userStats } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  if (user.role !== undefined || user.openId === ENV.ownerOpenId) {
    values.role = user.role ?? "admin";
    updateSet.role = values.role;
  }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function ensureUserStats(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(userStats).values({ userId }).onDuplicateKeyUpdate({ set: { userId } });
}

export async function getStats(userId: number) {
  const db = await getDb();
  if (!db) return { totalEncrypted: 0, totalDecrypted: 0, filesEncrypted: 0, filesDecrypted: 0 };
  await ensureUserStats(userId);
  const result = await db.select().from(userStats).where(eq(userStats.userId, userId)).limit(1);
  return result[0] ?? { userId, totalEncrypted: 0, totalDecrypted: 0, filesEncrypted: 0, filesDecrypted: 0 };
}

export async function recordActivity(input: InsertHistoryItem, statField: "totalEncrypted" | "totalDecrypted" | "filesEncrypted" | "filesDecrypted") {
  const db = await getDb();
  if (!db) return;
  await ensureUserStats(input.userId);
  await db.insert(history).values(input);
  const current = await getStats(input.userId);
  const next = {
    totalEncrypted: current.totalEncrypted,
    totalDecrypted: current.totalDecrypted,
    filesEncrypted: current.filesEncrypted,
    filesDecrypted: current.filesDecrypted,
  };
  next[statField] += 1;
  await db.update(userStats).set(next).where(eq(userStats.userId, input.userId));
}

export async function getHistory(userId: number, limit = 12) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(history).where(eq(history.userId, userId)).orderBy(desc(history.createdAt)).limit(Math.min(Math.max(limit, 1), 50));
}

export async function createEncryptedFile(input: InsertEncryptedFile) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(encryptedFiles).values(input);
  return Number(result[0].insertId);
}

export async function getEncryptedFileForUser(fileId: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(encryptedFiles).where(and(eq(encryptedFiles.id, fileId), eq(encryptedFiles.userId, userId))).limit(1);
  return result[0];
}
