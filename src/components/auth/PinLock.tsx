'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { verifyPasscode } from '@/lib/auth';

interface PinLockProps {
  onUnlock: () => void;
}

export function PinLock({ onUnlock }: PinLockProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');

    if (next.length === 4) {
      if (verifyPasscode(next)) {
        sessionStorage.setItem('our_space_unlocked', 'true');
        onUnlock();
      } else {
        setError('Not quite — try our special date.');
        setTimeout(() => setPin(''), 400);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper-50 px-6">
      <div className="w-full max-w-xs border border-paper-300 bg-white p-8 shadow-card text-center">
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center border border-paper-200 bg-paper-100 text-terracotta-600">
          <Lock className="h-4 w-4" />
        </div>
        <h1 className="font-serif text-xl text-ink-900">Just Us Two</h1>
        <p className="mt-1 text-xs text-ink-500">Enter our 4-digit passcode</p>

        <div className="my-6 flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-3 w-3 border transition-colors ${
                pin.length > i
                  ? 'border-terracotta-600 bg-terracotta-600'
                  : 'border-paper-300 bg-paper-50'
              }`}
            />
          ))}
        </div>

        {error && <p className="mb-4 text-xs text-terracotta-700">{error}</p>}

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map((key, idx) =>
            key === '' ? (
              <div key={idx} />
            ) : (
              <button
                key={key}
                type="button"
                onClick={() => (key === '←' ? setPin((p) => p.slice(0, -1)) : handleDigit(key))}
                className="h-12 border border-paper-200 bg-paper-50 font-mono text-base text-ink-900 active:bg-paper-200"
              >
                {key}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
