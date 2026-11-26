export type CallMode = 'audio' | 'video';

export interface IceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface SignalPayload {
  type: 'ring' | 'offer' | 'answer' | 'ice' | 'hangup';
  mode?: CallMode;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  senderEmail: string;
}

/**
 * Builds WebRTC ICE servers including Google STUN + optional TURN relay
 * for reliable cellular (4G/5G) NAT traversal.
 */
export function buildIceServers(env: {
  turnUrl?: string;
  turnUsername?: string;
  turnCredential?: string;
} = {
  turnUrl: process.env.NEXT_PUBLIC_TURN_URL,
  turnUsername: process.env.NEXT_PUBLIC_TURN_USERNAME,
  turnCredential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
}): IceServerConfig[] {
  const servers: IceServerConfig[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  if (env.turnUrl && env.turnUrl.trim().length > 0) {
    servers.push({
      urls: env.turnUrl.trim(),
      username: env.turnUsername || undefined,
      credential: env.turnCredential || undefined,
    });
  }

  return servers;
}
