'use client';
// 세로형(1080×1920) 쇼츠·릴스 영상을 브라우저에서 바로 만듭니다 — 서버 비용 0원
// 영상 형식 6가지 × 색 테마 4가지 × 장면 전환 3가지 × 음악 3가지 → 매번 다른 느낌
export const W = 1080, H = 1920;
export const THEMES = [
  { n: '감빛', a: '#e4572e', b: '#7a1f0c', t: '#ffffff', k: '#ffd166', p: '#fff4e6' },
  { n: '숲속', a: '#2d6a4f', b: '#0b2b1f', t: '#ffffff', k: '#ffe28a', p: '#eef6ef' },
  { n: '밤하늘', a: '#283d8f', b: '#0c1233', t: '#ffffff', k: '#9be7ff', p: '#eef1fb' },
  { n: '한지', a: '#f3e7d3', b: '#d9c3a0', t: '#2a1d10', k: '#c0392b', p: '#fbf6ec' }
];
export const STYLES = [
  { id: 'caption', n: '자막형', d: '큰 자막이 가운데' },
  { id: 'cinema', n: '영화형', d: '그림·사진이 화면 가득' },
  { id: 'card', n: '카드 넘기기', d: '카드가 옆에서 쓱' },
  { id: 'typewriter', n: '타자기', d: '글씨가 한 자씩' },
  { id: 'letter', n: '손편지', d: '편지지에 손글씨' },
  { id: 'recipe', n: '단계별', d: 'STEP 1, 2, 3 방법 소개' }
];
export const MOODS = [{ id: 'calm', n: '잔잔하게' }, { id: 'warm', n: '따뜻하게' }, { id: 'bright', n: '경쾌하게' }];
const SANS = '"Noto Sans KR", sans-serif', PEN = '"Nanum Pen Script", "Noto Sans KR", cursive';

export async function ensureFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(['900 80px "Noto Sans KR"', '700 40px "Noto Sans KR"', '500 60px "Noto Sans KR"', '400 100px "Nanum Pen Script"'].map(f => document.fonts.load(f, '가나다').catch(() => {})));
}

/** 장면별 시간표: 해설 음성 길이에 맞춰 장면 길이를 정합니다 */
export function timeline(data, voices = [], style = 'caption', clips = []) {
  const slow = style === 'typewriter' || style === 'letter' ? 0.8 : 0;
  const segs = []; let t = 0;
  const add = (kind, i, text, audio) => {
    const clip = kind === 'scene' ? clips[i] : null;
    const clipLen = clip ? Math.min(10, (isFinite(clip.duration) && clip.duration) || 5) : 0;
    const dur = Math.max(kind === 'title' ? 2.8 : 3.6 + slow + Math.min(1.5, text.length * 0.03), audio ? audio.duration + 0.6 : 0, clipLen);
    segs.push({ kind, i, text, start: t, dur, audio }); t += dur;
  };
  add('title', -1, data.title, voices[0]);
  data.scenes.forEach((s, i) => add('scene', i, s.text, voices[i + 1]));
  return { segs, total: t };
}

export function wrap(cx, text, max, font) {
  cx.font = font;
  const lines = []; let cur = '';
  for (const w of String(text).split(/(\s+)/)) {
    const tryL = cur + w;
    if (cx.measureText(tryL).width > max && cur.trim()) { lines.push(cur.trim()); cur = w.trimStart(); } else cur = tryL;
    while (cx.measureText(cur).width > max) { let k = cur.length; while (k > 1 && cx.measureText(cur.slice(0, k)).width > max) k--; lines.push(cur.slice(0, k)); cur = cur.slice(k); }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
const dims = (m) => [m.videoWidth || m.naturalWidth || m.width, m.videoHeight || m.naturalHeight || m.height];
export function cover(cx, img, x, y, w, h, zoom = 1) {
  const [nw, nh] = dims(img); if (!nw || !nh) return;
  const s = Math.max(w / nw, h / nh) * zoom;
  const iw = nw * s, ih = nh * s;
  cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip();
  cx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); cx.restore();
}
export function rrect(cx, x, y, w, h, r) { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); }
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const ok = (img) => !!img && !!(img.videoWidth || img.naturalWidth);
const isVid = (m) => typeof HTMLVideoElement !== 'undefined' && m instanceof HTMLVideoElement;

function gradientBg(cx, th, t) {
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.a); g.addColorStop(1, th.b);
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  cx.globalAlpha = 0.13; cx.fillStyle = th.k;
  for (let i = 0; i < 5; i++) { cx.beginPath(); cx.arc(W * (0.15 + 0.18 * i) + Math.sin(t * 0.4 + i) * 40, H * (0.2 + 0.14 * i) + Math.cos(t * 0.3 + i) * 40, 180 + i * 70, 0, 7); cx.fill(); }
  cx.globalAlpha = 1;
}
function lines(cx, L, x, y, lh, color, align = 'center') { cx.fillStyle = color; cx.textAlign = align; L.forEach((l, k) => cx.fillText(l, x, y + k * lh)); }

/* ── 형식별 그리기 ── */
const DRAW = {
  caption(cx, { seg, lt, e, th, img, t }) {
    if (ok(img)) {
      cover(cx, img, 0, 0, W, H, isVid(img) ? 1 : 1.06 + 0.08 * (lt / seg.dur));
      const g = cx.createLinearGradient(0, H * 0.3, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.8)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    } else gradientBg(cx, th, t);
    const ink = ok(img) ? '#fff' : th.t;
    if (seg.kind === 'title') {
      cx.fillStyle = th.k; cx.fillRect(W / 2 - 90, 690, 180 * e, 14);
      lines(cx, wrap(cx, seg.text, 880, `900 124px ${SANS}`), W / 2, 950 + (1 - e) * 30, 156, ink); return;
    }
    const L = wrap(cx, seg.text, 900, `900 96px ${SANS}`), bh = L.length * 128 + 90, y0 = ok(img) ? H - bh - 300 : (H - bh) / 2;
    if (ok(img)) { cx.fillStyle = 'rgba(0,0,0,.55)'; rrect(cx, 60, y0, W - 120, bh, 40); cx.fill(); }
    lines(cx, L, W / 2, y0 + 120 + (1 - e) * 30, 128, ink);
  },
  cinema(cx, { seg, lt, e, th, img, t }) {
    if (ok(img)) cover(cx, img, 0, 0, W, H, isVid(img) ? 1 : 1.04 + 0.12 * (lt / seg.dur)); else gradientBg(cx, th, t);
    cx.fillStyle = 'rgba(0,0,0,.25)'; cx.fillRect(0, 0, W, H);
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, 200); cx.fillRect(0, H - 420, W, 420);
    if (seg.kind === 'title') {
      cx.globalAlpha = e; cx.fillStyle = '#fff'; cx.fillRect(140, H / 2 - 150, W - 280, 3); cx.fillRect(140, H / 2 + 150, W - 280, 3);
      lines(cx, wrap(cx, seg.text, 820, `900 110px ${SANS}`), W / 2, H / 2 + 40, 130, '#fff'); return;
    }
    const L = wrap(cx, seg.text, 940, `700 72px ${SANS}`).slice(0, 3);
    cx.globalAlpha = e; lines(cx, L, W / 2, H - 420 + 120, 96, '#fff');
  },
  card(cx, { seg, e, th, img, idx, total }) {
    cx.fillStyle = th.b; cx.fillRect(0, 0, W, H);
    cx.globalAlpha = 0.12; cx.fillStyle = th.k; for (let i = 0; i < 14; i++) cx.fillRect(i * 90, 0, 40, H); cx.globalAlpha = 1;
    const x = 90 + (1 - e) * W * 0.9, y = 300, w = W - 180, h = 1300;
    cx.save(); cx.translate(x + w / 2, y + h / 2); cx.rotate((1 - e) * 0.12); cx.translate(-(x + w / 2), -(y + h / 2));
    cx.shadowColor = 'rgba(0,0,0,.35)'; cx.shadowBlur = 50; cx.shadowOffsetY = 20; cx.fillStyle = th.p; rrect(cx, x, y, w, h, 48); cx.fill(); cx.shadowColor = 'transparent';
    const imgH = ok(img) ? 620 : 0;
    if (imgH) { cx.save(); rrect(cx, x + 40, y + 40, w - 80, imgH, 32); cx.clip(); cover(cx, img, x + 40, y + 40, w - 80, imgH); cx.restore(); }
    cx.fillStyle = th.a === '#f3e7d3' ? th.k : th.a; cx.font = `900 64px ${SANS}`; cx.textAlign = 'left';
    cx.fillText(seg.kind === 'title' ? '오늘의 이야기' : String(idx).padStart(2, '0') + ` / ${String(total).padStart(2, '0')}`, x + 60, y + imgH + 140);
    const L = wrap(cx, seg.text, w - 120, `900 ${seg.kind === 'title' ? 100 : 84}px ${SANS}`).slice(0, imgH ? 4 : 7);
    lines(cx, L, x + 60, y + imgH + 270, seg.kind === 'title' ? 124 : 108, '#1d1a17', 'left');
    cx.restore();
  },
  typewriter(cx, { seg, lt, th, img, t }) {
    cx.fillStyle = '#17140f'; cx.fillRect(0, 0, W, H);
    if (ok(img)) {
      cx.save(); cx.translate(W / 2, 560); cx.rotate(-0.04); cx.fillStyle = '#f4efe6'; cx.fillRect(-330, -330, 660, 740);
      cover(cx, img, -300, -300, 600, 600); cx.restore();
    }
    const full = seg.text, n = Math.floor(full.length * Math.min(1, lt / Math.max(0.8, seg.dur * 0.55)));
    const font = seg.kind === 'title' ? `900 104px ${SANS}` : `500 80px ${SANS}`;
    const L = wrap(cx, full.slice(0, n), 900, font), lh = seg.kind === 'title' ? 130 : 112;
    const y0 = ok(img) ? 1150 : H / 2 - (wrap(cx, full, 900, font).length * lh) / 2 + 60;
    lines(cx, L, 90, y0, lh, th.k === '#c0392b' ? '#f4efe6' : th.k, 'left');
    if (Math.floor(t * 2) % 2 === 0) { cx.font = font; const last = L[L.length - 1] || ''; cx.fillStyle = '#f4efe6'; cx.fillRect(90 + cx.measureText(last).width + 8, y0 + (L.length - 1) * lh - lh * 0.7, 8, lh * 0.8); }
  },
  letter(cx, { seg, lt, th, img }) {
    cx.fillStyle = '#f6efe2'; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(70,110,170,.25)'; cx.lineWidth = 3; for (let y = 360; y < H - 100; y += 120) { cx.beginPath(); cx.moveTo(60, y); cx.lineTo(W - 60, y); cx.stroke(); }
    cx.strokeStyle = 'rgba(200,60,60,.45)'; cx.beginPath(); cx.moveTo(150, 0); cx.lineTo(150, H); cx.stroke();
    let top = 470;
    if (ok(img)) {
      cx.save(); cx.translate(W / 2 + 40, 520); cx.rotate(0.035); cx.fillStyle = '#fff'; cx.shadowColor = 'rgba(0,0,0,.2)'; cx.shadowBlur = 24; cx.fillRect(-300, -280, 600, 560); cx.shadowColor = 'transparent';
      cover(cx, img, -270, -250, 540, 470); cx.fillStyle = 'rgba(255,220,140,.75)'; cx.fillRect(-90, -310, 180, 60); cx.restore(); top = 1000;
    }
    const L = wrap(cx, seg.text, 820, `400 ${seg.kind === 'title' ? 130 : 104}px ${PEN}`);
    const show = Math.ceil(L.length * Math.min(1, lt / Math.max(0.6, seg.dur * 0.5)));
    cx.font = `400 ${seg.kind === 'title' ? 130 : 104}px ${PEN}`;
    lines(cx, L.slice(0, show), 190, top + 60, 120, '#2a2a5e', 'left');
    if (seg.kind === 'title') { cx.font = `400 70px ${PEN}`; cx.fillStyle = th.k === '#ffd166' ? '#c0392b' : th.k; cx.textAlign = 'right'; cx.fillText('- 마음을 담아 -', W - 120, H - 240); }
  },
  recipe(cx, { seg, lt, e, th, img, idx, total }) {
    cx.fillStyle = th.p; cx.fillRect(0, 0, W, H);
    const ih = 980;
    if (ok(img)) { cx.save(); rrect(cx, 0, -60, W, ih + 60, 70); cx.clip(); cover(cx, img, 0, 0, W, ih, 1.03 + 0.05 * (lt / seg.dur)); cx.restore(); }
    else { cx.fillStyle = th.a; rrect(cx, 0, -60, W, ih + 60, 70); cx.fill(); }
    const label = seg.kind === 'title' ? '오늘 알려드릴게요' : `STEP ${idx}`;
    cx.font = `900 56px ${SANS}`; const lw = cx.measureText(label).width + 80;
    cx.fillStyle = th.a === '#f3e7d3' ? th.k : th.a; rrect(cx, 80, ih - 50, lw, 100, 50); cx.fill();
    cx.fillStyle = '#fff'; cx.textAlign = 'left'; cx.fillText(label, 120, ih + 20);
    const L = wrap(cx, seg.text, W - 160, `900 ${seg.kind === 'title' ? 104 : 84}px ${SANS}`).slice(0, 5);
    cx.globalAlpha = e; lines(cx, L, 80, ih + 200 + (1 - e) * 30, seg.kind === 'title' ? 128 : 110, '#1d1a17', 'left'); cx.globalAlpha = 1;
    if (seg.kind !== 'title') for (let i = 0; i < total; i++) { cx.fillStyle = i < idx ? (th.a === '#f3e7d3' ? th.k : th.a) : 'rgba(0,0,0,.15)'; cx.beginPath(); cx.arc(W / 2 - (total - 1) * 30 + i * 60, H - 150, 16, 0, 7); cx.fill(); }
  }
};

/** AI 클립 재생 맞추기: 지금 장면의 클립만 처음부터 재생, 나머지는 멈춤 */
export function syncClips(tl, t, clips = [], st = {}) {
  const seg = tl.segs.find(s => t >= s.start && t < s.start + s.dur);
  const active = seg && seg.kind === 'scene' && clips[seg.i] ? seg.i : -1;
  if (st.active !== active) {
    clips.forEach((c, k) => { if (!c) return; if (k === active) { try { c.currentTime = 0; } catch {} c.play().catch(() => {}); } else c.pause(); });
    st.active = active;
  }
  return st;
}
export function stopClips(clips = []) { clips.forEach(c => c && c.pause()); }

export function drawFrame(cx, t, tl, { style = 'caption', theme = 0, images = [], brand = '', clips = [] } = {}) {
  const th = THEMES[theme] || THEMES[0];
  const si = tl.segs.findIndex(s => t >= s.start && t < s.start + s.dur);
  const seg = tl.segs[si < 0 ? tl.segs.length - 1 : si];
  if (!seg) return;
  const lt = t - seg.start, n = images.length;
  const still = n ? images[seg.kind === 'title' ? 0 : (n > 1 ? (seg.i + 1) % n : 0)] : null;
  const clip = seg.kind === 'scene' ? clips[seg.i] : (!n ? clips.find(Boolean) : null);
  const img = ok(clip) ? clip : still;
  const e = ease(lt / 0.6), total = tl.segs.length - 1, idx = seg.i + 1;
  cx.save(); cx.textBaseline = 'alphabetic';
  // 장면 전환 (형식마다 다르게, 장면마다 번갈아)
  const tr = ['fade', 'zoom', 'slide'][(idx + STYLES.findIndex(s => s.id === style)) % 3];
  if (style === 'caption' || style === 'cinema') {
    if (tr === 'zoom') { const z = 1 + (1 - e) * 0.06; cx.translate(W / 2, H / 2); cx.scale(z, z); cx.translate(-W / 2, -H / 2); }
    if (tr === 'slide') cx.translate((1 - e) * 80, 0);
  }
  (DRAW[style] || DRAW.caption)(cx, { seg, lt, e, th, img, t, idx, total });
  cx.restore();
  if (tr === 'fade' && lt < 0.35 && si > 0) { cx.fillStyle = `rgba(0,0,0,${0.6 * (1 - lt / 0.35)})`; cx.fillRect(0, 0, W, H); }
  cx.globalAlpha = 1;
  const light = style === 'letter' || style === 'recipe';
  if (brand) { cx.font = `700 40px ${SANS}`; cx.textAlign = 'center'; cx.fillStyle = light ? '#6b625a' : '#fff'; cx.globalAlpha = 0.8; cx.fillText(brand, W / 2, H - 70); cx.globalAlpha = 1; }
  cx.fillStyle = th.k; cx.fillRect(0, H - 16, W * Math.min(1, t / tl.total), 16);
}

/* ── 배경음악 (분위기 3가지) ── */
function music(ac, dest, dur, vol, mood) {
  const m = ac.createGain(); m.gain.value = 0; m.connect(dest);
  m.gain.linearRampToValueAtTime(vol, ac.currentTime + 1.2);
  m.gain.setValueAtTime(vol, ac.currentTime + Math.max(1.3, dur - 2));
  m.gain.linearRampToValueAtTime(0, ac.currentTime + dur);
  const note = (f, s, len, type = 'sine', g = 0.25) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = type; o.frequency.value = f; gg.gain.setValueAtTime(0, s); gg.gain.linearRampToValueAtTime(g, s + Math.min(0.9, len * 0.25)); gg.gain.linearRampToValueAtTime(0, s + len); o.connect(gg).connect(m); o.start(s); o.stop(s + len + 0.05); };
  const t0 = ac.currentTime;
  const P = {
    calm: { ch: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]], bar: 4 },
    warm: { ch: [[174.6, 220, 261.6], [146.8, 174.6, 220], [233.1, 293.7, 349.2], [261.6, 329.6, 392]], bar: 3.2 },
    bright: { ch: [[261.6, 329.6, 392], [196, 246.9, 293.7], [220, 261.6, 329.6], [174.6, 220, 261.6]], bar: 2.2 }
  }[mood] || null;
  const p = P || { ch: [[261.6, 329.6, 392]], bar: 4 };
  for (let b = 0; b * p.bar < dur; b++) {
    const c = p.ch[b % p.ch.length], s = t0 + b * p.bar;
    c.forEach(f => note(f, s, p.bar + 0.2, 'sine', mood === 'bright' ? 0.12 : 0.22));
    if (mood === 'warm') c.forEach((f, k) => note(f * 2, s + k * (p.bar / 3), 0.9, 'triangle', 0.08));
    if (mood === 'bright') for (let k = 0; k < 8; k++) note(c[k % 3] * 2, s + k * (p.bar / 8), 0.22, 'triangle', 0.1);
  }
}

/** 장면 해설 mp3를 받아 AudioBuffer로 */
export async function loadVoices(data, onProgress) {
  const ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100);
  const texts = [data.title, ...data.scenes.map(s => s.narration || s.text)];
  let done = 0;
  return Promise.all(texts.map(async (text) => {
    try {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (!r.ok) throw 0;
      return await ac.decodeAudioData(await r.arrayBuffer());
    } catch { return null; } finally { onProgress?.(++done / texts.length); }
  }));
}

export function pickMime() {
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  return (typeof MediaRecorder !== 'undefined' && types.find(t => MediaRecorder.isTypeSupported(t))) || '';
}

/** 실시간으로 그리며 녹화 → Blob */
function cloneClip(c) {
  return new Promise((res) => {
    const v = document.createElement('video'); v.src = c.src; v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'auto';
    v.onloadeddata = () => res(v); v.onerror = () => res(null);
  });
}

export async function record(canvas, data, { style, theme, images, voices = [], brand, mood = 'calm', clips = [], clipAudio = false, onProgress }) {
  await ensureFonts();
  const cx = canvas.getContext('2d');
  const rc = await Promise.all(clips.map(c => (c ? cloneClip(c) : null)));   // 녹화 전용 복사본
  const tl = timeline(data, voices, style, rc);
  const mime = pickMime();
  if (!canvas.captureStream || !mime) throw new Error('이 기기에서는 영상을 만들 수 없어요. 크롬 최신 버전에서 해 주세요.');
  const stream = canvas.captureStream(30);
  const ac = new AudioContext(); await ac.resume();
  const dest = ac.createMediaStreamDestination();
  const hasVoice = voices.some(Boolean);
  music(ac, dest, tl.total, hasVoice ? 0.06 : 0.16, mood);
  const t0 = ac.currentTime + 0.15;
  tl.segs.forEach(s => { if (s.audio) { const src = ac.createBufferSource(); src.buffer = s.audio; src.connect(dest); src.start(t0 + s.start + 0.25); } });
  if (clipAudio) rc.forEach(v => { if (!v) return; try { v.muted = false; const g = ac.createGain(); g.gain.value = hasVoice ? 0.35 : 0.9; ac.createMediaElementSource(v).connect(g).connect(dest); } catch {} });
  dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000, audioBitsPerSecond: 128_000 });
  const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const stopped = new Promise(r => (rec.onstop = r));
  rec.start(500);
  const sync = {};
  await new Promise(res => {
    const f = () => {
      const t = ac.currentTime - t0;
      syncClips(tl, t, rc, sync);
      drawFrame(cx, Math.max(0, Math.min(t, tl.total - 0.01)), tl, { style, theme, images, brand, clips: rc });
      onProgress?.(Math.max(0, Math.min(1, t / tl.total)));
      if (t < tl.total) requestAnimationFrame(f); else res();
    };
    f();
  });
  rec.stop(); await stopped; ac.close().catch(() => {});
  rc.forEach(v => { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } });
  const type = mime.split(';')[0];
  return { blob: new Blob(parts, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm', duration: tl.total };
}
