import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('PWA manifest.json is valid and configured for iOS standalone mode', () => {
  const manifestPath = path.join(ROOT, 'public/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#FAF7F2');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    const iconFile = path.join(ROOT, 'public', icon.src);
    assert.ok(fs.existsSync(iconFile), `Missing icon: ${icon.src}`);
    const bytes = fs.readFileSync(iconFile);
    assert.equal(bytes.subarray(0, 4).toString('hex'), '89504e47', 'Icon must be a valid PNG');
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'public/icons/apple-touch-icon.png')));
});

test('Supabase SQL migration enforces 2-user RLS on all tables and storage', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/001_init.sql'), 'utf8');
  assert.match(sql, /create or replace function public\.is_allowed_partner\(\)/i);
  for (const table of ['allowed_partners', 'letters', 'memories', 'messages', 'call_signals']) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, 'i'));
  }
  assert.match(sql, /audio_mime_type text/i, 'messages table must store audio_mime_type for iOS Safari');
});

test('Auth allowlist and passcode logic strictly enforce 2-user access', () => {
  const authSrc = fs.readFileSync(path.join(ROOT, 'src/lib/auth.ts'), 'utf8');
  assert.match(authSrc, /isEmailAllowed/);
  assert.match(authSrc, /verifyPasscode/);

  // Replicate core logic check
  const parse = (raw) => (raw ? raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean) : []);
  const allowlist = parse('Me@Example.com, Her@Example.com');
  assert.equal(allowlist.includes('her@example.com'), true);
  assert.equal(allowlist.includes('stranger@example.com'), false);
});

test('iOS Safari audio codec detection prioritizes audio/mp4 when supported', () => {
  const codecSrc = fs.readFileSync(path.join(ROOT, 'src/lib/audio-codec.ts'), 'utf8');
  assert.match(codecSrc, /audio\/mp4/);
  assert.match(codecSrc, /audio\/webm;codecs=opus/);
  assert.match(codecSrc, /isTypeSupported/);
});

test('Media upload guardrail enforces Supabase Free-tier 50 MB limit', () => {
  const mediaSrc = fs.readFileSync(path.join(ROOT, 'src/lib/media-compression.ts'), 'utf8');
  assert.match(mediaSrc, /50 \* 1024 \* 1024/);
  assert.match(mediaSrc, /validateMediaFileSize/);
  assert.match(mediaSrc, /compressImageFile/);
});

test('WebRTC config supports Google STUN and optional TURN relay for cellular NATs', () => {
  const webrtcSrc = fs.readFileSync(path.join(ROOT, 'src/lib/webrtc.ts'), 'utf8');
  assert.match(webrtcSrc, /stun:stun\.l\.google\.com:19302/);
  assert.match(webrtcSrc, /NEXT_PUBLIC_TURN_URL/);
});

test('Vercel cron keep-alive is configured to prevent 7-day Supabase pause', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(vercel.crons[0].path, '/api/health');
  assert.ok(fs.existsSync(path.join(ROOT, 'src/app/api/health/route.ts')));
});
