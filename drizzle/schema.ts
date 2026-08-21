import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Per-user activity history table for encryptions, decryptions, and file ops.
 */
export const history = mysqlTable("history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  actionType: mysqlEnum("actionType", ["encrypt_text", "decrypt_text", "encrypt_file", "decrypt_file"]).notNull(),
  details: text("details"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HistoryItem = typeof history.$inferSelect;
export type InsertHistoryItem = typeof history.$inferInsert;

/**
 * Encrypted files table referencing S3 storage via storage key.
 */
export const encryptedFiles = mysqlTable("encrypted_files", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  fileType: varchar("fileType", { length: 64 }).notNull(), // txt, pdf, docx, png, jpg, zip
  storageKey: text("storageKey").notNull(),
  fileSize: bigint("fileSize", { mode: "number" }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EncryptedFile = typeof encryptedFiles.$inferSelect;
export type InsertEncryptedFile = typeof encryptedFiles.$inferInsert;

/**
 * User statistics summary table for fast dashboard rendering.
 */
export const userStats = mysqlTable("user_stats", {
  userId: int("userId").primaryKey(),
  totalEncrypted: int("totalEncrypted").default(0).notNull(),
  totalDecrypted: int("totalDecrypted").default(0).notNull(),
  filesEncrypted: int("filesEncrypted").default(0).notNull(),
  filesDecrypted: int("filesDecrypted").default(0).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = typeof userStats.$inferInsert;
