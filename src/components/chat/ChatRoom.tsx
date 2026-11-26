'use client';

import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Send } from 'lucide-react';
import type { ChatMessage } from '@/types';
import { pickSupportedAudioMimeType } from '@/lib/audio-codec';

interface ChatRoomProps {
  messages: ChatMessage[];
  currentUserEmail: string;
  onSendText: (text: string) => Promise<void>;
  onSendVoice: (blob: Blob, mimeType: string, extension: string, durationSeconds: number) => Promise<void>;
}

export function ChatRoom({
  messages,
  currentUserEmail,
  onSendText,
  onSendVoice,
}: ChatRoomProps) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const formatRef = useRef<{ mimeType: string; extension: string }>({ mimeType: '', extension: 'webm' });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const value = text.trim();
    setText('');
    await onSendText(value);
  };

  const startRecording = async () => {
    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chosen = pickSupportedAudioMimeType();
      formatRef.current = chosen;

      const options = chosen.mimeType ? { mimeType: chosen.mimeType } : undefined;
      const recorder = new MediaRecorder(stream, options);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const actualMime = recorder.mimeType || chosen.mimeType || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        if (blob.size > 0) {
          await onSendVoice(blob, actualMime, chosen.extension, Math.max(1, recordSeconds));
        }
        setRecordSeconds(0);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      setMicError('Microphone access was blocked. Allow mic permission in Safari settings.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  return (
    <section className="flex h-[calc(100vh-11rem)] flex-col">
      <div className="border-b border-paper-200 pb-3">
        <h2 className="font-serif text-xl text-ink-900">Just Us</h2>
        <p className="text-xs text-ink-500">Private chat &amp; voice notes</p>
      </div>

      {micError && (
        <div className="mt-2 border border-terracotta-600/40 bg-terracotta-100 px-3 py-2 text-xs text-terracotta-700">
          {micError}
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto py-4">
        {messages.map((msg) => {
          const isMine = msg.sender_email.toLowerCase() === currentUserEmail.toLowerCase();
          return (
            <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] border px-3.5 py-2.5 text-sm ${
                  isMine
                    ? 'border-terracotta-600 bg-terracotta-600 text-white'
                    : 'border-paper-300 bg-white text-ink-900'
                }`}
              >
                {msg.kind === 'text' ? (
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                ) : (
                  <div className="space-y-1">
                    <span className="block text-[11px] opacity-80">
                      Voice note {msg.duration_seconds ? `· ${msg.duration_seconds}s` : ''}
                    </span>
                    {msg.audio_url && (
                      <audio controls preload="metadata" className="h-8 max-w-[220px]">
                        <source src={msg.audio_url} type={msg.audio_mime_type || 'audio/mp4'} />
                      </audio>
                    )}
                  </div>
                )}
                <span
                  className={`mt-1 block text-[10px] ${
                    isMine ? 'text-white/75' : 'text-ink-500'
                  }`}
                >
                  {new Date(msg.created_at).toLocaleTimeString(undefined, {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-paper-200 bg-paper-50 pt-3">
        <button
          type="button"
          onClick={recording ? stopRecording : startRecording}
          aria-label={recording ? 'Stop recording' : 'Record voice note'}
          className={`flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
            recording
              ? 'border-terracotta-700 bg-terracotta-700 text-white'
              : 'border-paper-300 bg-white text-ink-700 hover:border-terracotta-600'
          }`}
        >
          {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
        </button>

        {recording ? (
          <div className="flex h-10 flex-1 items-center border border-terracotta-600/40 bg-terracotta-100 px-3 text-xs font-medium text-terracotta-700">
            Recording voice note... {recordSeconds}s (tap square to send)
          </div>
        ) : (
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="h-10 flex-1 border border-paper-300 bg-white px-3 text-sm text-ink-900 outline-none focus:border-terracotta-600"
          />
        )}

        <button
          type="submit"
          disabled={recording || !text.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center bg-terracotta-600 text-white disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
