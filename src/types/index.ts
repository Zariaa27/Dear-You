export type LetterTemplate = 'vintage' | 'polaroid' | 'minimal';

export interface Letter {
  id: string;
  sender_email: string;
  sender_name: string;
  title: string;
  body: string;
  template: LetterTemplate;
  sealed: boolean;
  opened_at?: string | null;
  created_at: string;
}

export interface MemoryItem {
  id: string;
  uploader_email: string;
  media_type: 'image' | 'video';
  storage_path: string;
  public_url: string;
  caption: string | null;
  taken_on: string;
  collection: string;
  file_size_bytes: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender_email: string;
  sender_name: string;
  kind: 'text' | 'voice';
  content: string | null;
  audio_url: string | null;
  audio_mime_type: string | null;
  duration_seconds: number | null;
  created_at: string;
}

export type AppTab = 'letters' | 'album' | 'chat';
