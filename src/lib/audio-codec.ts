export interface AudioFormatChoice {
  mimeType: string;
  extension: string;
}

const PREFERRED_AUDIO_TYPES: AudioFormatChoice[] = [
  { mimeType: 'audio/mp4', extension: 'm4a' }, // Native iOS Safari 14.5+ & reliable cross-device playback
  { mimeType: 'audio/webm;codecs=opus', extension: 'webm' },
  { mimeType: 'audio/webm', extension: 'webm' },
  { mimeType: 'audio/ogg;codecs=opus', extension: 'ogg' },
];

/**
 * Picks the best supported MediaRecorder audio MIME type for the current browser.
 * Prevents silent recording failures on iOS Safari (which historically lacked WebM).
 */
export function pickSupportedAudioMimeType(
  isSupported: (mime: string) => boolean = (mime) =>
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)
): AudioFormatChoice {
  for (const candidate of PREFERRED_AUDIO_TYPES) {
    try {
      if (isSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Ignore browser quirks on exotic MIME checks
    }
  }
  return { mimeType: '', extension: 'webm' };
}
