'use client';

import { useState, useEffect } from 'react';
import { BookHeart, Image as ImageIcon, MessageCircle, Phone, Video } from 'lucide-react';
import type { AppTab, ChatMessage, Letter, LetterTemplate, MemoryItem } from '@/types';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { PinLock } from '@/components/auth/PinLock';
import { LetterSection } from '@/components/letters/LetterSection';
import { MemoryGallery } from '@/components/album/MemoryGallery';
import { ChatRoom } from '@/components/chat/ChatRoom';
import { CallOverlay } from '@/components/call/CallOverlay';
import type { CallMode } from '@/lib/webrtc';

const DEMO_LETTERS: Letter[] = [
  {
    id: 'demo-1',
    sender_email: 'you@example.com',
    sender_name: 'Me',
    title: 'My reply to your letter',
    body: 'My handwriting is still terrible, so I built us a quiet little corner of the internet instead.\n\nNo ads, no noise—just our letters, our photos, and a place to talk whenever we want.',
    template: 'vintage',
    sealed: true,
    created_at: new Date().toISOString(),
  },
];

const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    sender_email: 'you@example.com',
    sender_name: 'Me',
    kind: 'text',
    content: 'Welcome to Our Space. Tap "Add to Home Screen" in Safari so it feels like a real app.',
    audio_url: null,
    audio_mime_type: null,
    duration_seconds: null,
    created_at: new Date().toISOString(),
  },
];

export default function HomePage() {
  const [tab, setTab] = useState<AppTab>('letters');
  const [unlocked, setUnlocked] = useState(false);
  const [userEmail, setUserEmail] = useState('you@example.com');
  const [userName, setUserName] = useState('Me');
  const [letters, setLetters] = useState<Letter[]>(DEMO_LETTERS);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>(DEMO_MESSAGES);
  const [activeCallMode, setActiveCallMode] = useState<CallMode | null>(null);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (sessionStorage.getItem('our_space_unlocked') === 'true' || !process.env.NEXT_PUBLIC_APP_PASSCODE) {
      setUnlocked(true);
    }

    if (!configured) return;

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        window.location.href = '/login';
        return;
      }
      setUserEmail(data.user.email || '');
      setUserName(data.user.email?.split('@')[0] || 'Partner');
    });

    // Initial fetches
    supabase.from('letters').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setLetters(data as Letter[]);
    });
    supabase.from('memories').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setMemories(data as MemoryItem[]);
    });
    supabase.from('messages').select('*').order('created_at', { ascending: true }).then(({ data }) => {
      if (data) setMessages(data as ChatMessage[]);
    });

    // Realtime subscriptions
    const sub = supabase
      .channel('our-space-db')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'letters' }, (payload) => {
        setLetters((prev) => [payload.new as Letter, ...prev]);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setMessages((prev) => [...prev, payload.new as ChatMessage]);
      })
      .subscribe();

    return () => {
      sub.unsubscribe();
    };
  }, [configured]);

  const handleSendLetter = async (payload: { title: string; body: string; template: LetterTemplate }) => {
    if (!configured) {
      setLetters((prev) => [
        {
          id: `demo-${Date.now()}`,
          sender_email: userEmail,
          sender_name: userName,
          ...payload,
          sealed: true,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      return;
    }

    const supabase = createClient();
    await supabase.from('letters').insert({
      sender_email: userEmail,
      sender_name: userName,
      ...payload,
    });
  };

  const handleOpenLetter = async (id: string) => {
    setLetters((prev) => prev.map((l) => (l.id === id ? { ...l, sealed: false } : l)));
    if (!configured) return;
    const supabase = createClient();
    await supabase.from('letters').update({ sealed: false, opened_at: new Date().toISOString() }).eq('id', id);
  };

  const handleUploadMemory = async (payload: {
    file: File;
    mediaType: 'image' | 'video';
    caption: string;
    collection: string;
  }) => {
    if (!configured) {
      const localUrl = URL.createObjectURL(payload.file);
      setMemories((prev) => [
        {
          id: `mem-${Date.now()}`,
          uploader_email: userEmail,
          media_type: payload.mediaType,
          storage_path: payload.file.name,
          public_url: localUrl,
          caption: payload.caption || null,
          taken_on: new Date().toISOString().slice(0, 10),
          collection: payload.collection,
          file_size_bytes: payload.file.size,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      return;
    }

    const supabase = createClient();
    const path = `${Date.now()}-${payload.file.name}`;
    const { error: uploadErr } = await supabase.storage.from('memories').upload(path, payload.file);
    if (uploadErr) throw uploadErr;

    const { data: signed } = await supabase.storage.from('memories').createSignedUrl(path, 60 * 60 * 24 * 30);
    await supabase.from('memories').insert({
      uploader_email: userEmail,
      media_type: payload.mediaType,
      storage_path: path,
      public_url: signed?.signedUrl || '',
      caption: payload.caption || null,
      collection: payload.collection,
      file_size_bytes: payload.file.size,
    });
  };

  const handleSendText = async (content: string) => {
    if (!configured) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          sender_email: userEmail,
          sender_name: userName,
          kind: 'text',
          content,
          audio_url: null,
          audio_mime_type: null,
          duration_seconds: null,
          created_at: new Date().toISOString(),
        },
      ]);
      return;
    }
    const supabase = createClient();
    await supabase.from('messages').insert({
      sender_email: userEmail,
      sender_name: userName,
      kind: 'text',
      content,
    });
  };

  const handleSendVoice = async (
    blob: Blob,
    mimeType: string,
    extension: string,
    durationSeconds: number
  ) => {
    if (!configured) {
      const localUrl = URL.createObjectURL(blob);
      setMessages((prev) => [
        ...prev,
        {
          id: `voice-${Date.now()}`,
          sender_email: userEmail,
          sender_name: userName,
          kind: 'voice',
          content: null,
          audio_url: localUrl,
          audio_mime_type: mimeType,
          duration_seconds: durationSeconds,
          created_at: new Date().toISOString(),
        },
      ]);
      return;
    }

    const supabase = createClient();
    const path = `voice-${Date.now()}.${extension}`;
    await supabase.storage.from('voice-notes').upload(path, blob, { contentType: mimeType });
    const { data: signed } = await supabase.storage.from('voice-notes').createSignedUrl(path, 60 * 60 * 24 * 30);
    await supabase.from('messages').insert({
      sender_email: userEmail,
      sender_name: userName,
      kind: 'voice',
      audio_url: signed?.signedUrl || '',
      audio_mime_type: mimeType,
      duration_seconds: durationSeconds,
    });
  };

  if (!unlocked) {
    return <PinLock onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div className="mx-auto min-h-screen max-w-xl bg-paper-50">
      {/* Persistent Top Header (no route reloads for iOS WebRTC permission stability) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-paper-200 bg-paper-50/95 px-4 py-3 backdrop-blur-sm">
        <div>
          <h1 className="font-serif text-lg tracking-tight text-ink-900">Our Space</h1>
          {!configured && (
            <span className="text-[10px] uppercase tracking-wider text-terracotta-600">
              Demo Preview Mode
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCallMode('audio')}
            aria-label="Start audio call"
            className="flex h-9 w-9 items-center justify-center border border-paper-300 bg-white text-ink-900 hover:border-terracotta-600"
          >
            <Phone className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveCallMode('video')}
            aria-label="Start video call"
            className="flex h-9 w-9 items-center justify-center border border-terracotta-600 bg-terracotta-600 text-white hover:bg-terracotta-700"
          >
            <Video className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="px-4 pt-5">
        {tab === 'letters' && (
          <LetterSection
            letters={letters}
            currentUserEmail={userEmail}
            currentUserName={userName}
            onSendLetter={handleSendLetter}
            onOpenLetter={handleOpenLetter}
          />
        )}
        {tab === 'album' && (
          <MemoryGallery memories={memories} onUploadMemory={handleUploadMemory} />
        )}
        {tab === 'chat' && (
          <ChatRoom
            messages={messages}
            currentUserEmail={userEmail}
            onSendText={handleSendText}
            onSendVoice={handleSendVoice}
          />
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 mx-auto flex max-w-xl border-t border-paper-200 bg-paper-50 pb-[env(safe-area-inset-bottom)]">
        {[
          { id: 'letters', label: 'Letters', icon: BookHeart },
          { id: 'album', label: 'Album', icon: ImageIcon },
          { id: 'chat', label: 'Chat', icon: MessageCircle },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as AppTab)}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active ? 'text-terracotta-600' : 'text-ink-500'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </nav>

      <CallOverlay
        currentUserEmail={userEmail}
        incomingMode={activeCallMode}
        onClose={() => setActiveCallMode(null)}
      />
    </div>
  );
}
