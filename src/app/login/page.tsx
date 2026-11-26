'use client';

import { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { isEmailAllowed } from '@/lib/auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const configured = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setMessage('');

    const normalized = email.trim().toLowerCase();
    if (configured && !isEmailAllowed(normalized)) {
      setStatus('error');
      setMessage('This space is private to just the two of us.');
      return;
    }

    if (!configured) {
      window.location.href = '/';
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: normalized,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      },
    });

    if (error) {
      setStatus('error');
      setMessage(error.message);
      return;
    }

    setStatus('sent');
    setMessage('Check your inbox for a one-tap sign-in link.');
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper-50 px-6">
      <div className="w-full max-w-sm border border-paper-300 bg-white p-8 shadow-paper">
        <p className="text-[11px] uppercase tracking-[0.2em] text-terracotta-600">Private Space</p>
        <h1 className="mt-2 font-serif text-2xl text-ink-900">Welcome home.</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          No passwords to remember—enter your email and tap the magic link we send you.
        </p>

        {status === 'sent' ? (
          <div className="mt-6 border border-sage-600/30 bg-sage-100 p-4 text-sm text-ink-900">
            <div className="flex items-center gap-2 font-medium text-sage-600">
              <CheckCircle2 className="h-4 w-4" />
              Link sent
            </div>
            <p className="mt-1 text-xs text-ink-700">{message}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-ink-700">Your email</span>
              <div className="mt-1.5 flex items-center border border-paper-300 bg-paper-50 px-3 py-2.5 focus-within:border-terracotta-600">
                <Mail className="mr-2.5 h-4 w-4 text-ink-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-500/60"
                />
              </div>
            </label>

            {status === 'error' && (
              <p className="text-xs text-terracotta-700">{message}</p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="flex w-full items-center justify-center gap-2 bg-terracotta-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-terracotta-700 disabled:opacity-60"
            >
              {status === 'sending' ? 'Sending link...' : 'Send Sign-In Link'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
