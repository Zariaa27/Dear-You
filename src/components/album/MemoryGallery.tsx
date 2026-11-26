'use client';

import { useState, useRef } from 'react';
import { ImagePlus, Play, X } from 'lucide-react';
import type { MemoryItem } from '@/types';
import { compressImageFile, validateMediaFileSize } from '@/lib/media-compression';

interface MemoryGalleryProps {
  memories: MemoryItem[];
  onUploadMemory: (payload: {
    file: File;
    mediaType: 'image' | 'video';
    caption: string;
    collection: string;
  }) => Promise<void>;
}

const COLLECTIONS = ['All', 'Everyday', 'Trips', 'Date Nights'];

export function MemoryGallery({ memories, onUploadMemory }: MemoryGalleryProps) {
  const [selectedCollection, setSelectedCollection] = useState('All');
  const [selectedMemory, setSelectedMemory] = useState<MemoryItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [caption, setCaption] = useState('');
  const [collection, setCollection] = useState('Everyday');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered =
    selectedCollection === 'All'
      ? memories
      : memories.filter((m) => m.collection === selectedCollection);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setError('');

    const isVideo = rawFile.type.startsWith('video/');
    const mediaType: 'image' | 'video' = isVideo ? 'video' : 'image';

    setUploading(true);
    try {
      const processedFile = isVideo ? rawFile : await compressImageFile(rawFile);
      const check = validateMediaFileSize(processedFile.size, mediaType);
      if (!check.ok) {
        setError(check.reason || 'File too large.');
        return;
      }

      await onUploadMemory({
        file: processedFile,
        mediaType,
        caption: caption.trim(),
        collection,
      });
      setCaption('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section className="space-y-5 pb-24">
      <div className="flex items-center justify-between border-b border-paper-200 pb-3">
        <div>
          <h2 className="font-serif text-xl text-ink-900">Our Album</h2>
          <p className="text-xs text-ink-500">Photos &amp; short clips, compressed cleanly for mobile</p>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 bg-terracotta-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-terracotta-700 disabled:opacity-60"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : 'Add Memory'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Optional caption & collection before picking a file */}
      <div className="grid grid-cols-1 gap-2 border border-paper-200 bg-white p-3 sm:grid-cols-3">
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Optional caption before upload..."
          className="border border-paper-200 bg-paper-50 px-2.5 py-1.5 text-xs text-ink-900 outline-none focus:border-terracotta-600 sm:col-span-2"
        />
        <select
          value={collection}
          onChange={(e) => setCollection(e.target.value)}
          className="border border-paper-200 bg-paper-50 px-2.5 py-1.5 text-xs text-ink-900 outline-none focus:border-terracotta-600"
        >
          {COLLECTIONS.filter((c) => c !== 'All').map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="border border-terracotta-600/40 bg-terracotta-100 px-3 py-2 text-xs text-terracotta-700">
          {error}
        </div>
      )}

      {/* Collection filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {COLLECTIONS.map((col) => (
          <button
            key={col}
            type="button"
            onClick={() => setSelectedCollection(col)}
            className={`shrink-0 border px-3 py-1 text-xs transition-colors ${
              selectedCollection === col
                ? 'border-ink-900 bg-ink-900 text-white'
                : 'border-paper-300 bg-white text-ink-700'
            }`}
          >
            {col}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-paper-300 bg-paper-100/60 p-8 text-center">
          <p className="font-serif text-base text-ink-700">No memories in this collection yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedMemory(item)}
              className="group relative border border-paper-300 bg-white p-1.5 text-left shadow-paper"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-paper-100">
                {item.media_type === 'image' ? (
                  <img
                    src={item.public_url}
                    alt={item.caption || 'Shared memory'}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center bg-ink-900">
                    <video
                      src={item.public_url}
                      playsInline
                      muted
                      preload="metadata"
                      className="h-full w-full object-cover opacity-80"
                    />
                    <span className="absolute flex h-9 w-9 items-center justify-center border border-white/60 bg-ink-900/70 text-white">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </div>
                )}
              </div>
              {item.caption && (
                <p className="mt-1.5 truncate px-0.5 text-[11px] text-ink-700">{item.caption}</p>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {selectedMemory && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/85 p-4">
          <div className="relative w-full max-w-lg border border-paper-300 bg-white p-3 shadow-card">
            <button
              type="button"
              onClick={() => setSelectedMemory(null)}
              aria-label="Close memory"
              className="absolute right-4 top-4 z-10 bg-white/90 p-1.5 text-ink-900"
            >
              <X className="h-4 w-4" />
            </button>
            {selectedMemory.media_type === 'image' ? (
              <img
                src={selectedMemory.public_url}
                alt={selectedMemory.caption || 'Memory'}
                className="max-h-[70vh] w-full object-contain bg-paper-100"
              />
            ) : (
              <video
                src={selectedMemory.public_url}
                controls
                playsInline
                autoPlay
                className="max-h-[70vh] w-full bg-black"
              />
            )}
            <div className="mt-3 flex items-center justify-between px-1 pb-1">
              <p className="font-serif text-sm text-ink-900">
                {selectedMemory.caption || selectedMemory.collection}
              </p>
              <span className="text-[11px] text-ink-500">{selectedMemory.taken_on}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
