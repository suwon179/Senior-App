'use client';
// AI 그림 만들기 · 사진 저장(휴대폰은 공유 → 앨범 저장, 컴퓨터는 zip) · 블로그 글 복사

export const IMAGE_STYLES = [
  { id: 'watercolor', n: '수채화' }, { id: 'photo', n: '사진처럼' }, { id: 'storybook', n: '동화책' }, { id: 'ink', n: '수묵화' }
];

export function blobToImage(blob) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = URL.createObjectURL(blob); });
}

/** 그림 설명 여러 개 → AI 그림 (동시에 3개씩). 실패한 것은 null */
export async function makeAiImages(prompts, style, onEach) {
  const out = new Array(prompts.length).fill(null);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < prompts.length) {
      const i = next++;
      try {
        const r = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: prompts[i], style }) });
        if (!r.ok) throw 0;
        const blob = await r.blob();
        out[i] = { blob, img: await blobToImage(blob) };
      } catch { out[i] = null; }
      onEach?.(++done / prompts.length, i, out[i]);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return out;
}

/** 여러 파일 저장: 휴대폰은 공유창(사진 앱에 저장 가능), 아니면 zip 한 개로 */
export async function saveFiles(files, zipName = '내콘텐츠.zip') {
  const list = files.filter(f => f && f.blob);
  if (!list.length) return 'none';
  const asFiles = list.map(f => new File([f.blob], f.name, { type: f.blob.type || 'application/octet-stream' }));
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if (mobile && navigator.canShare?.({ files: asFiles })) {
    try { await navigator.share({ files: asFiles, title: '내 콘텐츠' }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  if (list.length === 1) { download(list[0].blob, list[0].name); return 'download'; }
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  list.forEach(f => zip.file(f.name, f.blob));
  download(await zip.generateAsync({ type: 'blob' }), zipName);
  return 'zip';
}
export function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** 네이버 블로그용 본문 (사진 넣을 자리 표시 포함) */
export function blogText(blog, { photoMarks = true } = {}) {
  const parts = [];
  if (photoMarks) parts.push('[대표사진 넣는 곳 — 블로그_00_대표사진]');
  parts.push(blog.intro, '');
  blog.sections.forEach((s, i) => {
    parts.push(`■ ${s.heading}`, '');
    if (photoMarks) parts.push(`[사진 ${i + 1} 넣는 곳 — 블로그_${String(i + 1).padStart(2, '0')}_사진]`, '');
    parts.push(s.body, '');
  });
  parts.push(blog.outro);
  return parts.join('\n');
}
export const blogTags = (blog) => blog.tags.map(t => '#' + t.replace(/\s+/g, '')).join(' ');

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** 서식(굵은 소제목)까지 복사 — 네이버 스마트에디터에 붙여넣으면 소제목이 굵게 들어갑니다 */
export async function copyBlogRich(blog) {
  const html = [`<p style="color:#888">[대표사진 넣는 곳]</p>`, `<p>${esc(blog.intro).replace(/\n/g, '<br>')}</p>`,
    ...blog.sections.map((s, i) => `<p><br></p><p><b style="font-size:19px">${esc(s.heading)}</b></p><p style="color:#888">[사진 ${i + 1} 넣는 곳]</p><p>${esc(s.body).replace(/\n/g, '<br>')}</p>`),
    `<p><br></p><p>${esc(blog.outro).replace(/\n/g, '<br>')}</p>`].join('');
  const plain = blogText(blog);
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]);
  } catch { await navigator.clipboard.writeText(plain); }
}
