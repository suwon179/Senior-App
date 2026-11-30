'use client';
import { useEffect, useRef } from 'react';
import { THEMES, STYLES, MOODS, W, H, timeline, drawFrame, ensureFonts, syncClips, stopClips } from '@/lib/video';
import { CARD_TEMPLATES, CARD_W, CARD_H, cardPages, drawCard, drawThumb, drawSection } from '@/lib/cards';
import { blogTags, copyBlogRich } from '@/lib/media';

export const Chips = ({ list, value, onChange, swatch }) => (
  <div className="chips">{list.map((x, i) => {
    const id = x.id ?? i;
    return <button key={id} className="chip" aria-pressed={value === id} onClick={() => onChange(id)}>{swatch && <i className="sw" style={{ background: x.a }} />}{x.n}</button>;
  })}</div>
);

/* ── 영상 ── */
export function VideoTab({ vid, setVid, look, setLook, images, brand, cvRef, show, clips = [], clipInfo = [], canClip, onRemake, busy }) {
  const anim = useRef(0);
  const style = look.style;
  useEffect(() => {
    if (!cvRef.current) return;
    let live = true;
    ensureFonts().then(() => live && cvRef.current && drawFrame(cvRef.current.getContext('2d'), 0.8, timeline(vid, [], style, clips), { style, theme: look.theme, images, brand, clips }));
    return () => { live = false; };
  }, [vid, style, look.theme, images, brand, cvRef, clips]);
  useEffect(() => () => { cancelAnimationFrame(anim.current); stopClips(clips); }, [clips]);
  const preview = () => {
    cancelAnimationFrame(anim.current);
    const tl = timeline(vid, [], style, clips), cx = cvRef.current.getContext('2d'), t0 = performance.now(), st = {};
    const f = () => { const t = (performance.now() - t0) / 1000; syncClips(tl, t, clips, st); drawFrame(cx, Math.min(t, tl.total - 0.01), tl, { style, theme: look.theme, images, brand, clips }); if (t < tl.total) anim.current = requestAnimationFrame(f); else stopClips(clips); };
    f();
  };
  const label = (i) => { const c = clipInfo[i]; return clips[i] ? 'AI 영상' : !c ? '그림' : c.state === 'make' ? '만드는 중…' : c.state === 'error' ? '실패' : '그림'; };
  const edit = (i, v) => setVid(d => ({ ...d, scenes: d.scenes.map((s, k) => (k === i ? { ...s, text: v, narration: v } : s)) }));
  return (
    <div hidden={!show}>
      <div className="preview">
        <div className="screen"><canvas ref={cvRef} width={W} height={H} /></div>
        <div>
          <h2>{vid.title}</h2>
          <div className="row"><button className="btn fill" onClick={preview}>미리 보기 ▶</button></div>
          <h3>영상 형식</h3>
          <div className="chips">
            {STYLES.map(s => <button key={s.id} className="chip col" aria-pressed={style === s.id} onClick={() => setLook(l => ({ ...l, style: s.id }))}><b>{s.n}</b><small>{s.d}</small></button>)}
            <button className="chip col" onClick={() => setLook(l => ({ ...l, style: STYLES.filter(s => s.id !== l.style)[Math.floor(Math.random() * 5)].id, theme: Math.floor(Math.random() * THEMES.length), mood: MOODS[Math.floor(Math.random() * 3)].id }))}><b>아무거나</b><small>새롭게 섞기</small></button>
          </div>
          <h3>색깔</h3><Chips list={THEMES} value={look.theme} onChange={v => setLook(l => ({ ...l, theme: v }))} swatch />
          <h3>배경음악</h3><Chips list={MOODS} value={look.mood} onChange={v => setLook(l => ({ ...l, mood: v }))} />
        </div>
      </div>
      <div className="card"><h2>장면별 글</h2>
        <div className="scene"><span className="n">제목</span><input value={vid.title} onChange={e => setVid(d => ({ ...d, title: e.target.value }))} /></div>
        {vid.scenes.map((s, i) => (
          <div className="scene" key={i}><span className="n">{i + 1}</span>
            <div className="scene-body">
              <input value={s.text} onChange={e => edit(i, e.target.value)} />
              {canClip && <div className="clipline"><span className={'tag ' + (clips[i] ? 'on' : clipInfo[i]?.state === 'error' ? 'bad' : '')}>{label(i)}</span>
                {clipInfo[i]?.state === 'error' && <small className="note">{clipInfo[i].err}</small>}
                <button className="link" disabled={busy} onClick={() => onRemake(i)}>{clips[i] ? 'AI 영상 다시 만들기' : 'AI 영상으로 만들기'}</button></div>}
            </div>
          </div>
        ))}
      </div>
      <div className="card"><h2>영상과 함께 올라갈 글</h2>
        <h3>유튜브 제목</h3><input className="full" value={vid.youtube.title} onChange={e => setVid(d => ({ ...d, youtube: { ...d.youtube, title: e.target.value } }))} />
        <h3>유튜브 설명</h3><textarea value={vid.youtube.description} onChange={e => setVid(d => ({ ...d, youtube: { ...d.youtube, description: e.target.value } }))} />
        <h3>릴스 글</h3><textarea value={vid.instagram.caption} onChange={e => setVid(d => ({ ...d, instagram: { caption: e.target.value } }))} />
      </div>
    </div>
  );
}

/* 캔버스 하나에 그림 한 장 */
function Canvas({ w, h, draw, deps, label }) {
  const ref = useRef(null);
  useEffect(() => { let live = true; ensureFonts().then(() => { if (live && ref.current) { const cx = ref.current.getContext('2d'); cx.clearRect(0, 0, w, h); draw(cx); } }); return () => { live = false; }; }, deps); // eslint-disable-line
  return <canvas ref={ref} width={w} height={h} aria-label={label} />;
}

/* ── 카드뉴스 ── */
export function CardsTab({ cards, setCards, look, setLook, images, brand, show }) {
  const pages = cardPages(cards);
  const setItem = (i, k, v) => setCards(c => ({ ...c, items: c.items.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
  return (
    <div hidden={!show}>
      <h2>카드뉴스 {pages.length}장 <span className="note">인스타그램에 사진 여러 장으로 올라가요</span></h2>
      <div className="cardstrip">
        {pages.map((p, i) => (
          <div className="cardthumb" key={i}>
            <Canvas w={CARD_W} h={CARD_H} label={`${i + 1}번째 카드`} deps={[JSON.stringify(p), look.cardTpl, look.theme, images, brand, pages.length]}
              draw={cx => drawCard(cx, p, { template: look.cardTpl, theme: look.theme, img: p.type === 'end' ? null : (images.length ? images[i % images.length] : null), index: i, total: pages.length, brand })} />
          </div>
        ))}
      </div>
      <h3>카드 모양</h3><Chips list={CARD_TEMPLATES} value={look.cardTpl} onChange={v => setLook(l => ({ ...l, cardTpl: v }))} />
      <h3>색깔</h3><Chips list={THEMES} value={look.theme} onChange={v => setLook(l => ({ ...l, theme: v }))} swatch />
      <div className="card"><h2>카드 글 고치기</h2>
        <h3>첫 장</h3>
        <input className="full" value={cards.cover.title} onChange={e => setCards(c => ({ ...c, cover: { ...c.cover, title: e.target.value } }))} />
        <input className="full mt" value={cards.cover.sub} onChange={e => setCards(c => ({ ...c, cover: { ...c.cover, sub: e.target.value } }))} />
        {cards.items.map((x, i) => (
          <div key={i}><h3>{i + 2}번째 장</h3>
            <input className="full" value={x.head} onChange={e => setItem(i, 'head', e.target.value)} />
            <textarea className="mt short" value={x.body} onChange={e => setItem(i, 'body', e.target.value)} />
          </div>
        ))}
        <h3>마지막 장</h3><input className="full" value={cards.end.text} onChange={e => setCards(c => ({ ...c, end: { text: e.target.value } }))} />
        <h3>인스타그램 글</h3><textarea value={cards.caption} onChange={e => setCards(c => ({ ...c, caption: e.target.value }))} />
      </div>
    </div>
  );
}

/* ── 네이버 블로그 ── */
export function BlogTab({ blog, setBlog, look, images, brand, show }) {
  const setSec = (i, k, v) => setBlog(b => ({ ...b, sections: b.sections.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
  const chars = (blog.intro + blog.sections.map(s => s.heading + s.body).join('') + blog.outro).replace(/\s/g, '').length;
  return (
    <div hidden={!show}>
      <h2>네이버 블로그 글 <span className="note">약 {chars.toLocaleString()}자 · 사진 {blog.sections.length + 1}장</span></h2>
      <article className="blogview">
        <textarea className="btitle" rows={2} value={blog.title} onChange={e => setBlog(b => ({ ...b, title: e.target.value.replace(/\n/g, ' ') }))} aria-label="블로그 제목" />
        <div className="bimg sq"><Canvas w={1080} h={1080} label="대표사진" deps={[blog.title, look.theme, images, brand]} draw={cx => drawThumb(cx, blog.title, { theme: look.theme, img: images[0], brand })} /></div>
        <textarea className="bbody" value={blog.intro} onChange={e => setBlog(b => ({ ...b, intro: e.target.value }))} aria-label="도입" />
        {blog.sections.map((s, i) => (
          <section key={i}>
            <input className="bhead" value={s.heading} onChange={e => setSec(i, 'heading', e.target.value)} aria-label={`소제목 ${i + 1}`} />
            <div className="bimg"><Canvas w={1080} h={810} label={`사진 ${i + 1}`} deps={[s.heading, look.theme, images, i]} draw={cx => drawSection(cx, s.heading, i + 1, { theme: look.theme, img: images.length > 1 ? images[(i + 1) % images.length] : null })} /></div>
            <textarea className="bbody" value={s.body} onChange={e => setSec(i, 'body', e.target.value)} aria-label={`본문 ${i + 1}`} />
          </section>
        ))}
        <textarea className="bbody" value={blog.outro} onChange={e => setBlog(b => ({ ...b, outro: e.target.value }))} aria-label="마무리" />
        <p className="tags">{blogTags(blog)}</p>
      </article>
    </div>
  );
}

/* ── 블로그 붙여넣기 도우미 (결과 화면) ── */
export function BlogHelper({ blog, onSaveImages, flash }) {
  const copy = async (fn, e, msg) => { const b = e.currentTarget, o = b.textContent; try { await fn(); b.textContent = msg || '복사됐어요 ✓'; } catch { b.textContent = '복사 실패 — 길게 눌러 복사하세요'; } setTimeout(() => (b.textContent = o), 1800); };
  return (
    <div className="card blog-helper">
      <h2>네이버 블로그에 올리기</h2>
      <p className="note">네이버는 자동 글쓰기를 막아 두어서, 아래 순서대로 <b>붙여넣기만</b> 하시면 됩니다. (5분이면 끝나요)</p>
      <ol className="howto">
        <li><span>사진을 휴대폰 앨범(컴퓨터는 폴더)에 저장해요</span><button className="btn fill" onClick={onSaveImages}>블로그 사진 저장</button></li>
        <li><span>네이버 블로그 글쓰기를 열어요</span><a className="btn fill" href="https://blog.naver.com/GoBlogWrite.naver" target="_blank" rel="noopener">글쓰기 열기</a></li>
        <li><span>제목 칸에 붙여넣어요</span><button className="btn" onClick={e => copy(() => navigator.clipboard.writeText(blog.title), e)}>제목 복사</button></li>
        <li><span>본문 칸에 붙여넣어요 (소제목이 굵게 들어가요)</span><button className="btn" onClick={e => copy(() => copyBlogRich(blog), e)}>본문 복사</button></li>
        <li><span>[사진 넣는 곳] 자리에 저장한 사진을 차례로 넣어요</span></li>
        <li><span>맨 아래 태그 칸에 붙여넣고 ‘발행’을 눌러요</span><button className="btn" onClick={e => copy(() => navigator.clipboard.writeText(blogTags(blog)), e)}>태그 복사</button></li>
      </ol>
      {flash && <p className="note">{flash}</p>}
    </div>
  );
}
