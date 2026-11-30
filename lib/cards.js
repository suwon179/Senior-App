'use client';
// 카드뉴스(1080×1350, 인스타 세로 사진) · 블로그 대표사진(1080×1080) · 블로그 본문 사진(1080×810)
import { THEMES, wrap, cover, rrect, ensureFonts } from './video';

export const CARD_W = 1080, CARD_H = 1350;
export const CARD_TEMPLATES = [
  { id: 'bold', n: '큼직한 글씨' },
  { id: 'photo', n: '사진 위 글씨' },
  { id: 'memo', n: '메모지' },
  { id: 'clean', n: '깔끔한 정보형' }
];
const SANS = '"Noto Sans KR", sans-serif', PEN = '"Nanum Pen Script", "Noto Sans KR", cursive';
const accent = (th) => (th.a === '#f3e7d3' ? th.k : th.a);
const L = (cx, arr, x, y, lh, color, align = 'left') => { cx.fillStyle = color; cx.textAlign = align; arr.forEach((l, i) => cx.fillText(l, x, y + i * lh)); return y + arr.length * lh; };

/** cards 데이터 → 장 목록 */
export function cardPages(cards) {
  if (!cards) return [];
  return [{ type: 'cover', ...cards.cover }, ...cards.items.map(x => ({ type: 'item', ...x })), { type: 'end', text: cards.end?.text || '' }];
}

export function drawCard(cx, page, { template = 'bold', theme = 0, img, index = 0, total = 1, brand = '' }) {
  const th = THEMES[theme] || THEMES[0], Wc = CARD_W, Hc = CARD_H;
  cx.save(); cx.textBaseline = 'alphabetic';
  const usePhoto = img && img.naturalWidth;

  if (template === 'photo') {
    if (usePhoto) cover(cx, img, 0, 0, Wc, Hc); else { cx.fillStyle = th.b; cx.fillRect(0, 0, Wc, Hc); }
    const g = cx.createLinearGradient(0, Hc * 0.25, 0, Hc); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); cx.fillStyle = g; cx.fillRect(0, 0, Wc, Hc);
    if (page.type === 'cover') { cx.fillStyle = th.k; cx.fillRect(80, 860, 120, 12); const y = L(cx, wrap(cx, page.title, 920, `900 104px ${SANS}`), 80, 1000, 124, '#fff'); L(cx, wrap(cx, page.sub || '', 920, `500 48px ${SANS}`), 80, y + 10, 64, 'rgba(255,255,255,.85)'); }
    else if (page.type === 'item') { cx.fillStyle = th.k; cx.font = `900 48px ${SANS}`; cx.textAlign = 'left'; cx.fillText(`${index}`.padStart(2, '0'), 80, 820); const y = L(cx, wrap(cx, page.head, 920, `900 80px ${SANS}`), 80, 920, 96, '#fff'); L(cx, wrap(cx, page.body, 920, `500 44px ${SANS}`).slice(0, 4), 80, y + 20, 64, 'rgba(255,255,255,.9)'); }
    else L(cx, wrap(cx, page.text, 900, `900 84px ${SANS}`), Wc / 2, Hc / 2, 104, '#fff', 'center');
  } else if (template === 'memo') {
    cx.fillStyle = th.a; cx.fillRect(0, 0, Wc, Hc);
    cx.save(); cx.translate(Wc / 2, Hc / 2); cx.rotate(-0.015); cx.shadowColor = 'rgba(0,0,0,.3)'; cx.shadowBlur = 40; cx.shadowOffsetY = 16; cx.fillStyle = '#fffbea'; cx.fillRect(-440, -560, 880, 1120); cx.restore();
    cx.fillStyle = 'rgba(255,214,120,.8)'; cx.save(); cx.translate(Wc / 2, 140); cx.rotate(0.04); cx.fillRect(-120, -30, 240, 60); cx.restore();
    cx.strokeStyle = 'rgba(70,110,170,.2)'; cx.lineWidth = 3; for (let y = 330; y < 1200; y += 96) { cx.beginPath(); cx.moveTo(140, y); cx.lineTo(Wc - 140, y); cx.stroke(); }
    let top = 300;
    if (usePhoto && page.type !== 'end') { cx.save(); rrect(cx, 160, 220, Wc - 320, 440, 20); cx.clip(); cover(cx, img, 160, 220, Wc - 320, 440); cx.restore(); top = 760; }
    if (page.type === 'cover') { const y = L(cx, wrap(cx, page.title, 760, `400 130px ${PEN}`), 170, top + 60, 120, '#2a2a5e'); L(cx, wrap(cx, page.sub || '', 760, `400 76px ${PEN}`), 170, y + 20, 90, '#c0392b'); }
    else if (page.type === 'item') { const y = L(cx, wrap(cx, `${index}. ${page.head}`, 760, `400 100px ${PEN}`), 170, top + 40, 100, '#c0392b'); L(cx, wrap(cx, page.body, 760, `400 72px ${PEN}`).slice(0, usePhoto ? 4 : 7), 170, y + 10, 96, '#2a2a5e'); }
    else L(cx, wrap(cx, page.text, 760, `400 110px ${PEN}`), Wc / 2, Hc / 2, 120, '#2a2a5e', 'center');
  } else if (template === 'clean') {
    cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, Wc, Hc);
    cx.fillStyle = accent(th); cx.fillRect(0, 0, Wc, 18);
    let top = 160;
    if (usePhoto && page.type !== 'end') { cx.save(); rrect(cx, 80, 120, Wc - 160, 560, 28); cx.clip(); cover(cx, img, 80, 120, Wc - 160, 560); cx.restore(); top = 780; }
    if (page.type === 'cover') { cx.font = `700 40px ${SANS}`; cx.fillStyle = accent(th); cx.textAlign = 'left'; cx.fillText('오늘의 이야기', 80, top + 40); const y = L(cx, wrap(cx, page.title, 920, `900 96px ${SANS}`), 80, top + 150, 116, '#141414'); L(cx, wrap(cx, page.sub || '', 920, `500 46px ${SANS}`), 80, y + 10, 64, '#5b5b5b'); }
    else if (page.type === 'item') { cx.font = `900 150px ${SANS}`; cx.fillStyle = accent(th); cx.globalAlpha = 0.18; cx.textAlign = 'right'; cx.fillText(String(index).padStart(2, '0'), Wc - 80, top + 110); cx.globalAlpha = 1; const y = L(cx, wrap(cx, page.head, 920, `900 76px ${SANS}`), 80, top + 90, 92, '#141414'); cx.fillStyle = accent(th); cx.fillRect(80, y - 30, 100, 8); L(cx, wrap(cx, page.body, 920, `400 46px ${SANS}`).slice(0, usePhoto ? 4 : 9), 80, y + 50, 70, '#333'); }
    else L(cx, wrap(cx, page.text, 900, `900 80px ${SANS}`), Wc / 2, Hc / 2, 100, '#141414', 'center');
  } else { // bold
    cx.fillStyle = page.type === 'item' && index % 2 === 0 ? th.b : th.a; cx.fillRect(0, 0, Wc, Hc);
    cx.globalAlpha = 0.12; cx.fillStyle = th.k; cx.beginPath(); cx.arc(Wc - 120, 160, 260, 0, 7); cx.fill(); cx.beginPath(); cx.arc(100, Hc - 120, 200, 0, 7); cx.fill(); cx.globalAlpha = 1;
    let top = 260;
    if (usePhoto && page.type !== 'end') { cx.save(); rrect(cx, 80, 100, Wc - 160, 520, 40); cx.clip(); cover(cx, img, 80, 100, Wc - 160, 520); cx.restore(); top = 720; }
    const ink = th.t;
    if (page.type === 'cover') { const y = L(cx, wrap(cx, page.title, 920, `900 ${usePhoto ? 100 : 124}px ${SANS}`), 80, top + 110, usePhoto ? 120 : 148, ink); cx.fillStyle = th.k; cx.fillRect(80, y - 10, 140, 12); L(cx, wrap(cx, page.sub || '', 920, `500 50px ${SANS}`), 80, y + 80, 66, ink); }
    else if (page.type === 'item') { cx.font = `900 54px ${SANS}`; const lab = `${index}`.padStart(2, '0'); cx.fillStyle = th.k; rrect(cx, 80, top, 130, 84, 42); cx.fill(); cx.fillStyle = '#1d1a17'; cx.textAlign = 'center'; cx.fillText(lab, 145, top + 62); const y = L(cx, wrap(cx, page.head, 920, `900 84px ${SANS}`), 80, top + 200, 100, ink); L(cx, wrap(cx, page.body, 920, `500 48px ${SANS}`).slice(0, usePhoto ? 4 : 8), 80, y + 30, 72, ink); }
    else L(cx, wrap(cx, page.text, 900, `900 90px ${SANS}`), Wc / 2, Hc / 2, 110, ink, 'center');
  }
  // 쪽 번호 + 채널 이름
  cx.font = `700 34px ${SANS}`; cx.textAlign = 'right'; cx.globalAlpha = 0.75;
  cx.fillStyle = template === 'clean' ? '#777' : template === 'memo' ? '#fff' : (template === 'photo' ? '#fff' : th.t);
  cx.fillText(`${index_(page, index, total)} / ${total}`, Wc - 60, Hc - 50);
  if (brand) { cx.textAlign = 'left'; cx.fillText(brand, 60, Hc - 50); }
  cx.restore();
}
const index_ = (page, i, total) => (page.type === 'cover' ? 1 : page.type === 'end' ? total : i + 1);

/** 블로그 대표사진 (정사각형) */
export function drawThumb(cx, title, { theme = 0, img, brand = '' }) {
  const th = THEMES[theme] || THEMES[0], S = 1080;
  if (img && img.naturalWidth) { cover(cx, img, 0, 0, S, S); cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(0, 0, S, S); }
  else { cx.fillStyle = th.a; cx.fillRect(0, 0, S, S); }
  cx.strokeStyle = '#fff'; cx.lineWidth = 6; cx.strokeRect(50, 50, S - 100, S - 100);
  const lines = wrap(cx, title, 860, `900 104px ${SANS}`).slice(0, 4);
  const y0 = S / 2 - (lines.length * 124) / 2 + 90;
  L(cx, lines, S / 2, y0, 124, img ? '#fff' : th.t, 'center');
  if (brand) { cx.font = `700 40px ${SANS}`; cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(brand, S / 2, S - 100); }
}

/** 블로그 본문 사진: 그림이 있으면 그 그림, 없으면 소제목 카드 */
export function drawSection(cx, heading, n, { theme = 0, img }) {
  const th = THEMES[theme] || THEMES[0], w = 1080, h = 810;
  if (img && img.naturalWidth) { cover(cx, img, 0, 0, w, h); return; }
  cx.fillStyle = th.p; cx.fillRect(0, 0, w, h);
  cx.fillStyle = accent(th); cx.font = `900 200px ${SANS}`; cx.globalAlpha = 0.15; cx.textAlign = 'left'; cx.fillText(String(n).padStart(2, '0'), 60, 230); cx.globalAlpha = 1;
  cx.fillRect(80, 300, 120, 12);
  L(cx, wrap(cx, heading, 900, `900 88px ${SANS}`).slice(0, 4), 80, 440, 108, '#1d1a17');
}

const toJpeg = (c) => new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** 카드뉴스 전체 JPEG */
export async function renderCards(cards, opts) {
  await ensureFonts();
  const pages = cardPages(cards), out = [];
  for (let i = 0; i < pages.length; i++) {
    const c = mk(CARD_W, CARD_H), imgs = opts.images || [];
    const img = imgs.length ? imgs[i % imgs.length] : null;
    drawCard(c.getContext('2d'), pages[i], { ...opts, img: pages[i].type === 'end' ? null : img, index: i, total: pages.length });
    out.push({ name: `카드뉴스_${String(i + 1).padStart(2, '0')}.jpg`, blob: await toJpeg(c) });
  }
  return out;
}

/** 블로그 사진 전체 JPEG: 대표사진 + 소제목마다 1장 */
export async function renderBlogImages(blog, { theme, images = [], brand }) {
  await ensureFonts();
  const out = [];
  const t = mk(1080, 1080); drawThumb(t.getContext('2d'), blog.title, { theme, img: images[0], brand });
  out.push({ name: '블로그_00_대표사진.jpg', blob: await toJpeg(t) });
  for (let i = 0; i < blog.sections.length; i++) {
    const c = mk(1080, 810); const img = images.length > 1 ? images[(i + 1) % images.length] : null;
    drawSection(c.getContext('2d'), blog.sections[i].heading, i + 1, { theme, img });
    out.push({ name: `블로그_${String(i + 1).padStart(2, '0')}_사진.jpg`, blob: await toJpeg(c) });
  }
  return out;
}
