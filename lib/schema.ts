import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// 1. DOCUMENTS Table
export const documents = pgTable('documents', {
  id: text('id').primaryKey(),
  account_name: text('account_name').notNull(),
  specifier: text('specifier').notNull(),
  sku: text('sku').notNull(),
  date: text('date').notNull(),
  status: text('status').notNull(),
  icon: text('icon').notNull(),
  file_name: text('file_name'),
  mime_type: text('mime_type'),
  uploaded_by: text('uploaded_by'),
  notes: text('notes'),
});

// 2. READ_ACCESS_REQUESTS Table
export const readAccessRequests = pgTable('read_access_requests', {
  id: text('id').primaryKey(),
  document_id: text('document_id').notNull(),
  requested_by: text('requested_by').notNull(),
  requested_at: text('requested_at').notNull(),
  status: text('status').notNull().default('pending'),
});

// 3. SESSION Table
export const sessions = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(), // Creates the session_token_unique constraint
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull(),
});

// 4. USERS Table
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull(),
  password: text('password').notNull(),
  role: text('role').notNull(),
});