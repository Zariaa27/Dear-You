import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

/**
 * Lightweight keep-alive endpoint triggered by Vercel Cron every 4 days
 * to prevent Supabase Free-tier projects from pausing after 7 days of inactivity.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || url.includes('your-project.supabase.co')) {
    return NextResponse.json({ ok: true, mode: 'demo', timestamp: new Date().toISOString() });
  }

  try {
    const supabase = createClient(url, key);
    await supabase.from('allowed_partners').select('email', { count: 'exact', head: true });
    return NextResponse.json({ ok: true, mode: 'live', timestamp: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Ping failed' },
      { status: 500 }
    );
  }
}
