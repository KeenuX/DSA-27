import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { enforceRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const signupBodySchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, {
    namespace: 'auth:signup',
    limit: 8,
    windowMs: 15 * 60 * 1000,
    message: 'Too many signup attempts from this network. Please wait a few minutes and try again.',
  });
  if (limited) return limited;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ fallback: true }, { status: 200, headers: NO_STORE_HEADERS });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = signupBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? 'Invalid email or password' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    const isDuplicate =
      error.code === 'email_exists' ||
      error.code === 'user_already_exists' ||
      error.status === 422 ||
      msg.includes('already been registered') ||
      msg.includes('already exists');

    if (isDuplicate) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in instead.' },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Sign-up failed' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!data.user) {
    return NextResponse.json(
      { error: 'Could not create account. Please try again.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json({ created: true }, { status: 201, headers: NO_STORE_HEADERS });
}
