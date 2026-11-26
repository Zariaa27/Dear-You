'use client';

import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { buildIceServers, type CallMode, type SignalPayload } from '@/lib/webrtc';

interface CallOverlayProps {
  currentUserEmail: string;
  incomingMode: CallMode | null;
  onClose: () => void;
}

export function CallOverlay({ currentUserEmail, incomingMode, onClose }: CallOverlayProps) {
  const [status, setStatus] = useState<'connecting' | 'ringing' | 'connected' | 'ended'>('connecting');
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(incomingMode === 'audio');
  const [error, setError] = useState('');

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);

  useEffect(() => {
    if (!incomingMode) return;
    let active = true;

    const cleanup = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      pcRef.current?.close();
      channelRef.current?.unsubscribe();
    };

    const startCall = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: incomingMode === 'video' ? { facingMode: 'user' } : false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const pc = new RTCPeerConnection({ iceServers: buildIceServers() });
        pcRef.current = pc;

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          if (remoteVideoRef.current && event.streams[0]) {
            remoteVideoRef.current.srcObject = event.streams[0];
            setStatus('connected');
          }
        };

        if (!isSupabaseConfigured()) {
          setStatus('ringing');
          return;
        }

        const supabase = createClient();
        const channel = supabase.channel('our-space-webrtc');
        channelRef.current = channel;

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            channel.send({
              type: 'broadcast',
              event: 'signal',
              payload: {
                type: 'ice',
                candidate: event.candidate.toJSON(),
                senderEmail: currentUserEmail,
              } satisfies SignalPayload,
            });
          }
        };

        channel
          .on('broadcast', { event: 'signal' }, async ({ payload }: { payload: SignalPayload }) => {
            if (payload.senderEmail === currentUserEmail) return;
            if (payload.type === 'offer' && payload.sdp) {
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              channel.send({
                type: 'broadcast',
                event: 'signal',
                payload: { type: 'answer', sdp: answer, senderEmail: currentUserEmail },
              });
              setStatus('connected');
            } else if (payload.type === 'answer' && payload.sdp) {
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
              setStatus('connected');
            } else if (payload.type === 'ice' && payload.candidate) {
              await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
            } else if (payload.type === 'hangup') {
              setStatus('ended');
              cleanup();
              onClose();
            }
          })
          .subscribe(async (subStatus) => {
            if (subStatus === 'SUBSCRIBED') {
              setStatus('ringing');
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              channel.send({
                type: 'broadcast',
                event: 'signal',
                payload: {
                  type: 'offer',
                  mode: incomingMode,
                  sdp: offer,
                  senderEmail: currentUserEmail,
                },
              });
            }
          });
      } catch {
        setError('Could not access camera/microphone. Check Safari site permissions.');
      }
    };

    startCall();
    return () => {
      active = false;
      cleanup();
    };
  }, [incomingMode, currentUserEmail, onClose]);

  if (!incomingMode) return null;

  const toggleMute = () => {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
  };

  const toggleVideo = () => {
    const next = !videoOff;
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setVideoOff(next);
  };

  const handleHangup = () => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'signal',
      payload: { type: 'hangup', senderEmail: currentUserEmail },
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-ink-900 p-6 text-white">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-terracotta-100">
            {incomingMode === 'video' ? 'Video Call' : 'Voice Call'}
          </p>
          <p className="mt-1 font-serif text-lg">
            {status === 'connected' ? 'Connected' : status === 'ringing' ? 'Calling...' : 'Connecting...'}
          </p>
        </div>
      </div>

      {error ? (
        <div className="border border-terracotta-600 bg-terracotta-700/30 p-4 text-sm">{error}</div>
      ) : (
        <div className="relative my-4 flex-1 overflow-hidden border border-white/15 bg-black">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`absolute bottom-3 right-3 h-32 w-24 border border-white/30 object-cover ${
              incomingMode === 'audio' || videoOff ? 'hidden' : ''
            }`}
          />
          {incomingMode === 'audio' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="flex h-20 w-20 items-center justify-center border border-white/25 bg-white/10">
                <Phone className="h-8 w-8 text-terracotta-100" />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-center gap-4 pb-4">
        <button
          type="button"
          onClick={toggleMute}
          className="flex h-12 w-12 items-center justify-center border border-white/25 bg-white/10"
          aria-label="Toggle mute"
        >
          {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        {incomingMode === 'video' && (
          <button
            type="button"
            onClick={toggleVideo}
            className="flex h-12 w-12 items-center justify-center border border-white/25 bg-white/10"
            aria-label="Toggle video"
          >
            {videoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
          </button>
        )}

        <button
          type="button"
          onClick={handleHangup}
          className="flex h-12 w-16 items-center justify-center bg-terracotta-600 text-white"
          aria-label="End call"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
