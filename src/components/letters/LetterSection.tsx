'use client';

import { useState } from 'react';
import { Feather, MailOpen, Send, X } from 'lucide-react';
import type { Letter, LetterTemplate } from '@/types';
import { LETTER_TEMPLATES } from './LetterTemplates';

interface LetterSectionProps {
  letters: Letter[];
  currentUserEmail: string;
  currentUserName: string;
  onSendLetter: (payload: {
    title: string;
    body: string;
    template: LetterTemplate;
  }) => Promise<void>;
  onOpenLetter: (id: string) => Promise<void>;
}

export function LetterSection({
  letters,
  onSendLetter,
  onOpenLetter,
}: LetterSectionProps) {
  const [composing, setComposing] = useState(false);
  const [activeLetter, setActiveLetter] = useState<Letter | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [template, setTemplate] = useState<LetterTemplate>('vintage');
  const [sending, setSending] = useState(false);

  const handleOpen = async (letter: Letter) => {
    setActiveLetter(letter);
    if (letter.sealed) {
      await onOpenLetter(letter.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      await onSendLetter({ title: title.trim(), body: body.trim(), template });
      setTitle('');
      setBody('');
      setComposing(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="space-y-5 pb-24">
      <div className="flex items-center justify-between border-b border-paper-200 pb-3">
        <div>
          <h2 className="font-serif text-xl text-ink-900">Letters &amp; Notes</h2>
          <p className="text-xs text-ink-500">Handwritten thoughts, minus the messy handwriting</p>
        </div>
        <button
          type="button"
          onClick={() => setComposing(true)}
          className="inline-flex items-center gap-1.5 bg-terracotta-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-terracotta-700"
        >
          <Feather className="h-3.5 w-3.5" />
          Write a Note
        </button>
      </div>

      {letters.length === 0 ? (
        <div className="border border-dashed border-paper-300 bg-paper-100/60 p-8 text-center">
          <p className="font-serif text-base text-ink-700">No letters yet.</p>
          <p className="mt-1 text-xs text-ink-500">Tap &ldquo;Write a Note&rdquo; to leave the first one.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {letters.map((letter) => {
            const tpl = LETTER_TEMPLATES[letter.template] || LETTER_TEMPLATES.vintage;
            return (
              <button
                key={letter.id}
                type="button"
                onClick={() => handleOpen(letter)}
                className={`w-full p-5 text-left transition-transform active:scale-[0.99] ${tpl.cardClass}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-terracotta-600">
                      From {letter.sender_name} · {tpl.name}
                    </span>
                    <h3 className={`mt-1 ${tpl.titleClass}`}>{letter.title}</h3>
                  </div>
                  {letter.sealed ? (
                    <span className="inline-flex items-center gap-1 border border-terracotta-600/30 bg-terracotta-100 px-2 py-0.5 text-[11px] font-medium text-terracotta-700">
                      Sealed
                    </span>
                  ) : (
                    <MailOpen className="h-4 w-4 shrink-0 text-ink-500" />
                  )}
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-ink-700">
                  {letter.sealed ? 'Tap to break the wax seal and read...' : letter.body}
                </p>
                <p className="mt-3 text-[11px] text-ink-500">
                  {new Date(letter.created_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Read Letter Modal */}
      {activeLetter && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/50 p-4">
          <div
            className={`animate-letter-unfold relative max-h-[85vh] w-full max-w-md overflow-y-auto p-6 shadow-card ${
              LETTER_TEMPLATES[activeLetter.template].cardClass
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveLetter(null)}
              aria-label="Close letter"
              className="absolute right-4 top-4 p-1 text-ink-500 hover:text-ink-900"
            >
              <X className="h-5 w-5" />
            </button>
            <p className="text-[11px] uppercase tracking-widest text-terracotta-600">
              From {activeLetter.sender_name}
            </p>
            <h3 className={`mt-2 ${LETTER_TEMPLATES[activeLetter.template].titleClass}`}>
              {activeLetter.title}
            </h3>
            <div className={`mt-4 whitespace-pre-wrap ${LETTER_TEMPLATES[activeLetter.template].bodyClass}`}>
              {activeLetter.body}
            </div>
            <p className="mt-6 border-t border-paper-300/60 pt-3 text-xs text-ink-500">
              Sent{' '}
              {new Date(activeLetter.created_at).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>
        </div>
      )}

      {/* Compose Letter Modal */}
      {composing && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink-900/50 sm:items-center sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="animate-letter-unfold w-full max-w-md border border-paper-300 bg-paper-50 p-6 shadow-card"
          >
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <h3 className="font-serif text-lg text-ink-900">Write a Letter</h3>
              <button
                type="button"
                onClick={() => setComposing(false)}
                className="text-ink-500 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <span className="text-xs font-medium text-ink-700">Choose stationery</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(Object.keys(LETTER_TEMPLATES) as LetterTemplate[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTemplate(key)}
                    className={`border p-2.5 text-left text-xs transition-colors ${
                      template === key
                        ? 'border-terracotta-600 bg-terracotta-100 text-ink-900'
                        : 'border-paper-300 bg-white text-ink-700'
                    }`}
                  >
                    <div className="font-medium">{LETTER_TEMPLATES[key].name}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A little note for you..."
                className="w-full border border-paper-300 bg-white px-3 py-2 text-sm text-ink-900 outline-none focus:border-terracotta-600"
              />
              <textarea
                required
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write from the heart..."
                className={`w-full p-3 text-sm outline-none focus:border-terracotta-600 ${LETTER_TEMPLATES[template].cardClass}`}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="mt-4 flex w-full items-center justify-center gap-2 bg-terracotta-600 py-3 text-sm font-medium text-white hover:bg-terracotta-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sealing & sending...' : 'Seal & Send Letter'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
