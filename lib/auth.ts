import 'server-only';
import { getSession } from './session';

export async function getUserId(): Promise<string | null> {
  const session = await getSession();
  if (!session?.userId) {
    return null;
  }
  return session.userId;
}