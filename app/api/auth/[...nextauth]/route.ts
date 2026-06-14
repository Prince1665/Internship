import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { db } from '@/lib/db';
import { users } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
        role: { label: 'Role', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password || !credentials?.role) {
          throw new Error('Missing credentials');
        }

        const email = String(credentials.email).trim().toLowerCase();
        const requestedRole = String(credentials.role).trim().toUpperCase();

        const found = await db.select().from(users).where(eq(users.email, email));
        const user = found[0];
        if (!user) throw new Error('User not found');

        const match = bcrypt.compareSync(credentials.password, user.password);
        if (!match) throw new Error('Invalid credentials');

        if (String(user.role).trim().toUpperCase() !== requestedRole) {
          throw new Error('Role mismatch');
        }

        return { id: user.id, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.role = (user as any).role;
        token.userId = (user as any).id;
        token.sessionToken = randomUUID();
      }
      return token;
    },
    async session({ session, token }: any) {
      session.user = session.user ?? {};
      session.user.role = token.role;
      session.user.id = token.userId;
      session.user.sessionToken = token.sessionToken;
      return session;
    },
  },
  // Keep default maxAge — session persistence is handled client-side
  // by the AuthGuard checking useSession() on every page load/restore.
  session: {
    strategy: 'jwt' as const,
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions as any);
export { handler as GET, handler as POST };
