import 'server-only';
import { cache } from 'react';
import { db } from '@/lib/db';
import { changeRequests } from '@/lib/schema';
import { and, eq, desc } from 'drizzle-orm';
import { ChangeRequest } from './definitions';

/**
 * Fetches the most recent change request for a given user and document.
 * This function is cached per-request using React's cache function for performance.
 */
export const getLatestChangeRequest = cache(
  async (documentId: string, userId: string): Promise<ChangeRequest | null> => {
    const result = await db
      .select()
      .from(changeRequests)
      .where(
        and(eq(changeRequests.documentId, documentId), eq(changeRequests.userId, userId)),
      )
      .orderBy(desc(changeRequests.createdAt))
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    return result[0] as ChangeRequest;
  },
);