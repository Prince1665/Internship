import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import postgres from 'postgres';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config({ path: '.env.local' });
const sql = postgres(process.env.DATABASE_URL!);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const role = String(body.role ?? 'SALES').toUpperCase();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }

    if (role === 'ADMIN') {
      return NextResponse.json({ error: 'Cannot create admin account via signup' }, { status: 403 });
    }

    if (!['SALES', 'KAM'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (existing.length) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    const id = crypto.randomUUID();
    const hash = bcrypt.hashSync(password, 10);

    await sql`INSERT INTO users (id, email, password, role) VALUES (${id}, ${email}, ${hash}, ${role})`;

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Unable to create user' }, { status: 500 });
  }
}
