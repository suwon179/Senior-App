'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdSlot from '@/components/AdSlot';
import { VideoTab, CardsTab, BlogTab, BlogHelper, Chips } from '@/components/Tabs';
import { useSpeech, say, parseCommand } from '@/lib/speech';
import { STYLES, MOODS, THEMES, record, loadVoices } from '@/lib/video';
import { renderCards, renderBlogImages } from '@/lib/cards';
import { makeAiImages, saveFiles, blobToImage, IMAGE_STYLES, blogText, blogTags } from '@/lib/media';
import { initYouTube, ytConnected, ytToken, ytDisconnect, uploadToYouTube } from '@/lib/youtube';
import { igStatus, igLogin, igLogout, uploadReel, uploadCarousel } from '@/lib/instagram';
import { makeClips, loadClip, toFirstFrame, cleanupClips } from '@/lib/aivideo';
import Shell from '@/components/Shell';
import Link from 'next/link';
import { useUser, platformOn, createPost } from '@/lib/supa';
import { timeline, drawFrame, W as VW, H as VH } from '@/lib/video';

const KINDS = ['일상 이야기', '요리 비법', '인생 조언', '옛날 추억', '건강 습관', '여행 이야기', '손주 이야기', '제품 소개'];
const OUTS = [{ id: 'video', n: '영상', d: '유튜브 쇼츠·릴스' }, { id: 'cards', n: '카드뉴스 사진', d: '인스타 사진 게시물' }, { id: 'blog', n: '네이버 블로그 글', d: '글 + 사진' }];
const EX = '오늘은 우리 손주들이 제일 좋아하는 된장찌개 끓이는 법을 알려줄게요. 먼저 멸치랑 다시마로 육수를 십 분 정도 내요. 된장은 한 숟가락 반, 고추장은 아주 조금만 넣어야 깊은 맛이 나요. 애호박, 두부, 양파를 넣고 마지막에 청양고추 하나 송송 썰어 넣으면 끝이에요. 우리 어머니가 늘 하시던 말씀이 있는데, 찌개는 서두르지 말고 뭉근하게 끓여야 정이 들어간대요.';
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const safe = (s) => String(s || '내이야기').replace(/[\\/:*?"<>|]/g, '').slice(0, 40);

export default function Make() {
  const { user } = useUser();
  const [step, setStep] = useState(1);
  const [fs, setFs] = useState(1);
  const [cfg, setCfg] = useState(null);
  const [phrases, setPhrases] = useState([]);
  const [kind, setKind] = useState(KINDS[0]);
  const [outs, setOuts] = useState({ video: true, cards: true, blog: true });
  const [targets, setTargets] = useState({ yt: true, igReel: true, igCards: true, app: true });
  const [auto, setAuto] = useState(true);
  const [privacy, setPrivacy] = useState('public');
  const [narrate, setNarrate] = useState(true);
  const [aiImg, setAiImg] = useState(true);
  const [imgStyle, setImgStyle] = useState('watercolor');
  const [styleMode, setStyleMode] = useState('auto'); // auto | random | fixed
  const [brand, setBrand] = useState('');
  const [look, setLook] = useState({ style: 'caption', theme: 0, mood: 'calm', cardTpl: 'bold' });
  const [photos, setPhotos] = useState([]);       // 내가 고른 사진 (Image)
  const [ai, setAi] = useState([]);               // AI 그림 [{img, blob}|null]
  const [vid, setVid] = useState(null);
  const [cards, setCards] = useState(null);
  const [blog, setBlog] = useState(null);
  const [tab, setTab] = useState('video');
  const [busy, setBusy] = useState('');
  const [prog, setProg] = useState(0);
  const [err, setErr] = useState('');
  const [yt, setYt] = useState(false);
  const [ig, setIg] = useState({ connected: false });
  const [result, setResult] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [hist, setHist] = useState([]);
  const [flash, setFlash] = useState('');
  // AI 영상(진짜 움직이는 영상)
  const [aiVid, setAiVid] = useState(true);
  const [vProv, setVProv] = useState('');
  const [vSec, setVSec] = useState(5);
  const [vCount, setVCount] = useState(3);
  const [vFirst, setVFirst] = useState(true);
  const [clipAudio, setClipAudio] = useState(false);
  const [vCode, setVCode] = useState('');
  const [clips, setClips] = useState([]);        // 장면별 <video> | null
  const [clipInfo, setClipInfo] = useState([]);  // 장면별 {state, err, p}
  const clipAbort = useRef(null);
  const cv = useRef(null), poolRef = useRef([]), cdTimer = useRef(0), sp = useRef(null), act = useRef({});
  const story = phrases.join(' ');
  const images = useMemo(() => [...photos, ...ai.filter(Boolean).map(x => x.img)], [photos, ai]);
  const st = useRef({}); st.current = { step, story, busy };
  const hasContent = !!(vid || cards || blog);
  const provs = cfg?.videoAi || [];
  const prov = provs.find(p => p.id === vProv) || provs[0];
  const useAiVid = !!(prov && aiVid && outs.video);
  useEffect(() => { poolRef.current = images; }, [images]);

  /* 초기 설정 */
  useEffect(() => {
    setFs(ls.get('fs', 1)); setPhrases(ls.get('phrases', [])); setKind(ls.get('kind', KINDS[0]));
    setOuts(ls.get('outs', { video: true, cards: true, blog: true })); setTargets({ app: true, ...ls.get('targets2', { yt: true, igReel: true, igCards: true }) });
    setAuto(ls.get('auto', true)); setPrivacy(ls.get('privacy', 'public')); setNarrate(ls.get('narrate', true));
    setAiImg(ls.get('aiImg', true)); setImgStyle(ls.get('imgStyle', 'watercolor')); setStyleMode(ls.get('styleMode', 'auto'));
    setBrand(ls.get('brand', '')); setAiVid(ls.get('aiVid', true)); setVProv(ls.get('vProv', '')); setVSec(ls.get('vSec', 5)); setVCount(ls.get('vCount', 3)); setVFirst(ls.get('vFirst', true)); setClipAudio(ls.get('clipAudio', false)); setVCode(ls.get('videoAiCode', '')); setLook(ls.get('look', { style: 'caption', theme: 0, mood: 'calm', cardTpl: 'bold' })); setHist(ls.get('hist2', []));
    fetch('/api/config').then(r => r.json()).then(setCfg).catch(() => setCfg({}));
    initYouTube(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
    igStatus().then(setIg);
    const q = new URLSearchParams(location.search);
    if (q.get('ig') === 'error') setErr('인스타그램 연결 실패: ' + (q.get('why') || ''));
    if (q.get('ig')) history.replaceState(null, '', '/make');
  }, []);
  useEffect(() => { document.documentElement.style.setProperty('--fs', fs); ls.set('fs', fs); }, [fs]);
  useEffect(() => { ls.set('phrases', phrases); }, [phrases]);
  useEffect(() => {
    ls.set('kind', kind); ls.set('outs', outs); ls.set('targets2', targets); ls.set('auto', auto); ls.set('privacy', privacy); ls.set('narrate', narrate);
    ls.set('aiImg', aiImg); ls.set('imgStyle', imgStyle); ls.set('styleMode', styleMode); ls.set('brand', brand); ls.set('look', look);
    ls.set('aiVid', aiVid); ls.set('vProv', vProv); ls.set('vSec', vSec); ls.set('vCount', vCount); ls.set('vFirst', vFirst); ls.set('clipAudio', clipAudio); ls.set('videoAiCode', vCode);
  }, [kind, outs, targets, auto, privacy, narrate, aiImg, imgStyle, styleMode, brand, look, aiVid, vProv, vSec, vCount, vFirst, clipAudio, vCode]);

  /* 음성 */
  const speak = useCallback((t) => say(t, { onStart: () => sp.current?.pause(), onEnd: () => sp.current?.resume() }), []);
  const onFinal = useCallback((phrase) => {
    const { cmd, rest } = parseCommand(phrase);
    if (rest) setPhrases(p => [...p, rest]);
    const s = st.current;
    if (cmd === 'make' && s.step === 1) setTimeout(() => act.current.makeAll(), 50);
    else if (cmd === 'upload' && s.step === 2) act.current.startFinish(false);
    else if (cmd === 'clear') { setPhrases([]); speak('처음부터 다시 말씀하세요.'); }
    else if (cmd === 'undo') setPhrases(p => p.slice(0, -1));
    else if (cmd === 'read') speak(s.story || '아직 받아 적은 말씀이 없어요.');
    else if (cmd === 'stop') sp.current?.stop();
  }, [speak]);
  const speech = useSpeech({ onFinal, serverStt: cfg ? !!cfg.stt : undefined });
  sp.current = speech;
  const toggleMic = () => { setErr(''); if (speech.listening) { speech.stop(); return; } window.speechSynthesis?.getVoices(); speech.start(); };

  /* 2. 한 번 말하고 → 영상·카드뉴스·블로그 동시에 */
  async function makeAll() {
    const s = st.current;
    if (s.busy) return;
    if (s.story.trim().length < 10) { setErr('조금 더 길게 말씀해 주세요.'); speak('조금 더 길게 말씀해 주세요.'); return; }
    const want = OUTS.map(o => o.id).filter(k => outs[k]);
    if (!want.length) { setErr('만들 것을 하나 이상 골라 주세요.'); return; }
    speech.stop(); setErr(''); setProg(0.05); setResult(null);
    setBusy(`${want.map(k => OUTS.find(o => o.id === k).n).join(' · ')}을(를) 만들고 있어요… (30초쯤)`);
    speak('네, 만들어 볼게요. 잠시만 기다려 주세요.');
    const call = (type) => fetch('/api/write', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, story: s.story, kind }) }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setProg(p => p + 0.25); return j; });
    const got = await Promise.allSettled(want.map(call));
    const res = Object.fromEntries(want.map((k, i) => [k, got[i].status === 'fulfilled' ? got[i].value : null]));
    const fails = want.filter(k => !res[k]);
    if (fails.length === want.length) { setBusy(''); setErr(got[0].reason?.message || '만들지 못했어요. 다시 눌러 주세요.'); speak('만들지 못했어요. 다시 해 주세요.'); return; }
    if (fails.length) setErr(`${fails.map(k => OUTS.find(o => o.id === k).n).join(', ')}은(는) 만들지 못했어요. 나머지는 준비됐어요.`);
    setVid(res.video); setCards(res.cards); setBlog(res.blog); setAi([]); setClips([]); setClipInfo([]);
    // 영상 형식: AI 추천 / 매번 다르게 / 고정
    if (res.video) setLook(l => styleMode === 'auto' ? { ...l, style: res.video.style, mood: res.video.mood }
      : styleMode === 'random' ? { ...l, style: STYLES[Math.floor(Math.random() * STYLES.length)].id, theme: Math.floor(Math.random() * THEMES.length), mood: MOODS[Math.floor(Math.random() * 3)].id, cardTpl: ['bold', 'photo', 'memo', 'clean'][Math.floor(Math.random() * 4)] } : l);
    setTab(want.find(k => res[k])); setStep(2); window.scrollTo({ top: 0, behavior: 'smooth' });
    const h = [{ d: new Date().toLocaleDateString('ko-KR'), t: res.video?.title || res.blog?.title || res.cards?.cover.title, vid: res.video, cards: res.cards, blog: res.blog, phrases }, ...ls.get('hist2', [])].slice(0, 10);
    ls.set('hist2', h); setHist(h);

    // AI 그림 (내 사진이 6장 이상이면 생략)
    if (cfg?.image && aiImg && photos.length < 6) {
      const src = res.video?.scenes || res.cards?.items || res.blog?.sections || [];
      const prompts = src.map(x => x.image_prompt).filter(Boolean).slice(0, 6 - photos.length);
      if (prompts.length) {
        setBusy(`그림을 그리고 있어요… (0/${prompts.length})`); setProg(0);
        const arr = new Array(prompts.length).fill(null);
        await makeAiImages(prompts, imgStyle, (p, i, v) => { arr[i] = v; setAi([...arr]); setProg(p); setBusy(`그림을 그리고 있어요… (${Math.round(p * prompts.length)}/${prompts.length})`); });
        poolRef.current = [...photos, ...arr.filter(Boolean).map(x => x.img)];
      }
    }
    // 진짜 움직이는 AI 영상
    if (useAiVid && res.video) {
      const n = vCount === 0 ? res.video.scenes.length : Math.min(vCount, res.video.scenes.length);
      await runClips(res.video, [...Array(n).keys()]);
    }
    setBusy('');
    if (auto) beginCountdown(); else speak('다 만들었어요. 확인하시고 올려 줘 라고 말씀하세요.');
  }

  /** 장면별 AI 영상 만들기 (idx: 만들 장면 번호들) */
  async function runClips(v, idx) {
    if (!prov) return;
    const pool = poolRef.current || [];
    const imgFor = (i) => (pool.length ? pool[pool.length > 1 ? (i + 1) % pool.length : 0] : null);
    clipAbort.current = new AbortController();
    setClipInfo(ci => { const c = [...ci]; idx.forEach(i => (c[i] = { state: 'make', p: 0 })); return c; });
    setBusy(`AI가 움직이는 영상을 만들고 있어요… (0/${idx.length}) 보통 1~3분`); setProg(0);
    speak('움직이는 영상을 만들고 있어요. 몇 분 걸릴 수 있어요.');
    const jobs = await Promise.all(idx.map(async i => {
      const sc = v.scenes[i];
      const img = vFirst ? imgFor(i) : null;
      return { prompt: `${sc.video_prompt || sc.image_prompt || sc.text}. Vertical 9:16 short, smooth natural motion, warm and gentle mood, no text or subtitles on screen.`, image: img ? await toFirstFrame(img) : undefined };
    }));
    const { errs } = await makeClips(jobs, {
      provider: prov.id, seconds: vSec, aspect: '9:16', signal: clipAbort.current.signal,
      onEach: async ({ done, total, progress, urls }) => {
        setProg(progress); setBusy(`AI가 움직이는 영상을 만들고 있어요… (${done}/${total}) 보통 1~3분`);
        urls.forEach((u, k) => {
          const i = idx[k];
          if (!u || loaded.has(u)) return; loaded.add(u);
          loadClip(u).then(el => { setClips(c => { const n = [...c]; n[i] = el; return n; }); setClipInfo(ci => { const c = [...ci]; c[i] = { state: 'done' }; return c; }); cleanupClips([u]); })
            .catch(e => setClipInfo(ci => { const c = [...ci]; c[i] = { state: 'error', err: e.message }; return c; }));
        });
      }
    });
    errs.forEach((e, k) => e && setClipInfo(ci => { const c = [...ci]; c[idx[k]] = { state: 'error', err: e }; return c; }));
    setClipInfo(ci => ci.map(x => (x && x.state === 'make' ? { state: 'skip' } : x)));
    await new Promise(r => setTimeout(r, 800)); // 마지막 클립 불러오기 대기
    const bad = errs.filter(Boolean);
    if (bad.length) setErr(`AI 영상 ${bad.length}개는 만들지 못했어요: ${bad[0]} — 그 장면은 그림으로 들어가요.`);
  }
  const loaded = useMemo(() => new Set(), []); // eslint-disable-line
  const skipClips = () => { clipAbort.current?.abort(); speak('기다리지 않고 진행할게요.'); };
  async function remakeClip(i) { if (busy || !vid) return; setErr(''); await runClips(vid, [i]); setBusy(''); }

  function beginCountdown() {
    clearInterval(cdTimer.current); let n = 10; setCountdown(n);
    speak('다 만들었어요. 십 초 뒤에 완성해서 올릴게요. 고치시려면 멈춤을 누르세요.');
    cdTimer.current = setInterval(() => { n -= 1; setCountdown(n); if (n <= 0) { clearInterval(cdTimer.current); setCountdown(0); act.current.finish(); } }, 1000);
  }
  const cancelCountdown = () => { clearInterval(cdTimer.current); setCountdown(0); speak('멈췄어요. 다 고치시면 완성하기를 누르세요.'); };

  /* 3. 완성 + 업로드 */
  function startFinish(fromClick) {
    clearInterval(cdTimer.current); setCountdown(0);
    const tokenP = vid && outs.video && targets.yt && cfg?.youtube && (fromClick || ytConnected()) ? ytToken().then(() => setYt(true)).catch(e => e) : null;
    finish(tokenP);
  }
  async function finish(tokenP) {
    if (st.current.busy || !hasContent) return;
    setErr(''); setProg(0);
    const out = { files: [] };
    try {
      if (vid && outs.video) {
        let voices = [];
        if (cfg?.tts && narrate) { setBusy('해설 목소리를 만들고 있어요…'); voices = await loadVoices(vid, p => setProg(p * 0.15)); }
        setBusy('영상을 만들고 있어요. 화면을 끄지 말아 주세요.');
        const r = await record(cv.current, vid, { ...look, images, voices, brand, clips, clipAudio, onProgress: p => setProg(0.15 + p * 0.45) });
        out.video = r.blob; out.ext = r.ext;
        out.files.push({ name: `${safe(vid.title)}.${r.ext}`, blob: r.blob });
      }
      if (cards && outs.cards) { setBusy('카드뉴스 사진을 만들고 있어요…'); out.cards = await renderCards(cards, { template: look.cardTpl, theme: look.theme, images, brand }); out.files.push(...out.cards); }
      if (blog && outs.blog) { setBusy('블로그 사진을 만들고 있어요…'); out.blogImgs = await renderBlogImages(blog, { theme: look.theme, images, brand }); out.files.push(...out.blogImgs, { name: '블로그_글.txt', blob: new Blob([`${blog.title}\n\n${blogText(blog)}\n\n${blogTags(blog)}`], { type: 'text/plain' }) }); }
      setResult({ ...out });

      const tokenErr = tokenP ? await tokenP : null;
      if (out.video && targets.yt && cfg?.youtube) {
        if (tokenErr instanceof Error) out.yt = { error: tokenErr.message, retry: true };
        else if (!ytConnected()) out.yt = { error: '유튜브가 연결되지 않았어요.', retry: true };
        else { setBusy('유튜브에 올리는 중이에요…'); try { out.yt = await uploadToYouTube(out.video, ytMeta(), p => setProg(0.6 + p * 0.15)); } catch (e) { out.yt = { error: e.message, retry: true }; } }
      }
      if (cfg?.instagram && (out.video && targets.igReel || out.cards && targets.igCards)) {
        if (!ig.connected) { if (out.video && targets.igReel) out.igReel = { error: '인스타그램이 연결되지 않았어요.', retry: true }; if (out.cards && targets.igCards) out.igCards = { error: '인스타그램이 연결되지 않았어요.', retry: true }; }
        else {
          if (out.video && targets.igReel) { try { out.igReel = await uploadReel(out.video, vid.instagram.caption, (m, p) => { setBusy('릴스: ' + m); setProg(p); }); } catch (e) { out.igReel = { error: e.message, retry: true }; } }
          if (out.cards && targets.igCards) { try { out.igCards = await uploadCarousel(out.cards.map(c => c.blob), cards.caption, (m, p) => { setBusy('카드뉴스: ' + m); setProg(p); }); } catch (e) { out.igCards = { error: e.message, retry: true }; } }
        }
      }
      // 우리 앱 피드에 올리기
      if (platformOn && targets.app) {
        if (!user) out.app = { error: '로그인하면 우리 앱에도 올라가요.', login: true };
        else {
          const ids = [];
          try {
            if (out.video) {
              const yt = out.yt?.id && out.yt.privacy !== 'private' ? out.yt.id : null;
              let poster = null;
              if (!yt) { const c = document.createElement('canvas'); c.width = VW / 2; c.height = VH / 2; const cx = c.getContext('2d'); cx.scale(0.5, 0.5); drawFrame(cx, 0.8, timeline(vid, [], look.style), { ...look, images, brand }); poster = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8)); }
              ids.push(await createPost(user.id, { kind: 'video', youtubeId: yt, video: out.video, poster, title: vid.title, caption: vid.instagram.caption, tags: vid.youtube.tags }, m => setBusy('우리 앱: ' + m)));
            }
            if (out.cards) ids.push(await createPost(user.id, { kind: 'images', images: out.cards.map(c => c.blob), title: cards.cover.title, caption: cards.caption }, m => setBusy('우리 앱: ' + m)));
            if (out.blogImgs && blog) ids.push(await createPost(user.id, { kind: 'text', images: out.blogImgs.map(c => c.blob), title: blog.title, caption: blog.intro.slice(0, 300), body: { intro: blog.intro, sections: blog.sections.map(s => ({ heading: s.heading, body: s.body })), outro: blog.outro }, tags: blog.tags }, m => setBusy('우리 앱: ' + m)));
            out.app = { url: `/p/${ids[0]}`, count: ids.length };
          } catch (e) { out.app = { error: e.message, retry: false }; }
        }
      }
      setResult({ ...out }); setBusy(''); setStep(3); window.scrollTo({ top: 0, behavior: 'smooth' });
      const okList = [out.app?.url && '우리 앱', out.yt?.url && '유튜브', out.igReel?.url && '인스타그램 릴스', out.igCards?.url && '인스타그램 카드뉴스'].filter(Boolean);
      speak(okList.length ? `${okList.join(', ')}에 올렸어요.${out.blogImgs ? ' 블로그 글은 화면 순서대로 붙여넣기만 하시면 돼요.' : ''} 수고 많으셨어요!` : '다 완성됐어요. 저장 버튼을 눌러 보관하세요.');
    } catch (e) { setBusy(''); setErr(e.message); if (out.files.length) { setResult({ ...out }); setStep(3); } speak('문제가 생겼어요. 화면의 안내를 봐 주세요.'); }
  }
  const ytMeta = () => ({ title: vid.youtube.title || vid.title, description: vid.youtube.description, tags: vid.youtube.tags, privacy });
  act.current = { makeAll, startFinish, finish };
  const busyIsClips = busy.startsWith('AI가 움직이는');

  async function retry(which) {
    try {
      if (which === 'yt') { await ytToken(); setYt(true); setBusy('유튜브에 올리는 중이에요…'); const y = await uploadToYouTube(result.video, ytMeta(), setProg); setResult(r => ({ ...r, yt: y })); }
      else {
        if (!ig.connected) { igLogin(() => igStatus().then(setIg)); return; }
        const r = which === 'igReel' ? await uploadReel(result.video, vid.instagram.caption, (m, p) => { setBusy(m); setProg(p); }) : await uploadCarousel(result.cards.map(c => c.blob), cards.caption, (m, p) => { setBusy(m); setProg(p); });
        setResult(x => ({ ...x, [which]: r }));
      }
      speak('올렸어요.');
    } catch (e) { setResult(x => ({ ...x, [which]: { error: e.message, retry: true } })); }
    setBusy('');
  }
  const connectYt = () => ytToken().then(() => setYt(true)).catch(e => setErr(e.message));
  const addPhotos = async (files) => { const arr = []; for (const f of [...files].slice(0, 10)) { try { arr.push(await blobToImage(f)); } catch {} } setPhotos(p => [...p, ...arr].slice(0, 10)); };
  const saveSome = async (files, zip) => { const r = await saveFiles(files, zip); setFlash(r === 'shared' ? '공유 창에서 ‘사진 저장’ 또는 ‘이미지 저장’을 누르세요.' : r === 'zip' ? '묶음 파일(zip)로 저장했어요. 열어서 사진을 꺼내 쓰세요.' : ''); };
  const reset = () => { setClips([]); setClipInfo([]); setPhrases([]); setVid(null); setCards(null); setBlog(null); setAi([]); setResult(null); setPhotos([]); setStep(1); setErr(''); };
  const videoUrl = useMemo(() => (result?.video ? URL.createObjectURL(result.video) : ''), [result?.video]);
  const cardUrls = useMemo(() => (result?.cards || []).map(c => URL.createObjectURL(c.blob)), [result?.cards]);
  const plat = (id) => OUTS.find(o => o.id === id);

  return (
    <Shell>
      <header className="top band">
        <div className="wrap">
          <div className="bar">
            <div><h1>말하면 영상이 됩니다</h1><p className="sub">한 번 이야기하면 영상·카드뉴스·블로그 글까지 만들어 올려 드려요.</p></div>
            <div className="sizes" role="group" aria-label="글씨 크기">{[1, 1.18, 1.36].map((v, i) => <button key={v} aria-pressed={fs === v} onClick={() => setFs(v)} style={{ fontSize: `${1 + i * 0.2}em` }}>가</button>)}</div>
          </div>
          <nav className="steps" aria-label="단계">
            {['말하기', '확인하기', '올리기'].map((l, i) => <button key={l} aria-current={step === i + 1 ? 'step' : undefined} disabled={(i === 1 && !hasContent) || (i === 2 && !result)} onClick={() => setStep(i + 1)}><b>{i + 1}</b>{l}</button>)}
          </nav>
        </div>
      </header>

      <div>
        {err && <div className="wrap band" style={{ paddingBottom: 0 }}><div className="status err" role="alert">{err}</div></div>}
        {busy && <div className="wrap band" style={{ paddingBottom: 0 }}><div className="status" aria-live="polite"><b>{busy}</b><div className="meter"><i style={{ width: `${Math.round(Math.min(1, prog) * 100)}%` }} /></div>{busyIsClips && <button className="btn mt" onClick={skipClips}>기다리지 않고 진행 (다 된 것만 쓰기)</button>}</div><AdSlot name="waiting" size="336×280" /></div>}

        {step === 1 && (
          <section>
            <div className="mic-field">
              <button className={'mic' + (speech.listening ? ' live' : '')} onClick={toggleMic} aria-label={speech.listening ? '말하기 멈추기' : '눌러서 말하기'} style={{ '--lv': speech.level }}>
                <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="22" y="6" width="20" height="34" rx="10" fill="#e4572e" /><rect x="26" y="10" width="5" height="18" rx="2.5" fill="#ffb59c" /><path d="M14 30a18 18 0 0 0 36 0" fill="none" stroke="#1d1a17" strokeWidth="5" strokeLinecap="round" /><path d="M32 48v9M22 58h20" stroke="#1d1a17" strokeWidth="5" strokeLinecap="round" /></svg>
              </button>
              <p className="mic-label">{speech.listening ? '듣고 있어요… 편하게 말씀하세요' : '빨간 버튼을 누르고 말씀하세요'}</p>
              <p className="mic-hint">{speech.listening ? '다 말씀하시고 “영상 만들어 줘” 라고 하시면 됩니다' : speech.mode === 'server' ? '말씀이 끝나면 버튼을 한 번 더 누르세요' : '“영상 만들어 줘” 라고 하시면 바로 만들어요'}</p>
              {speech.interim && <p className="live-cap" aria-live="polite">{speech.interim}</p>}
              {speech.error && <p className="mic-err" role="alert">{speech.error}</p>}
              {speech.mode === 'none' && <p className="mic-err">이 브라우저는 음성인식이 안 돼요. 크롬이나 삼성인터넷으로 열어 주세요.</p>}
              <div className="ad-gap"><AdSlot name="voice-top" size="320×100" /></div>
            </div>

            <div className="band" style={{ paddingTop: 0 }}><div className="wrap">
              <div className="card">
                <h2>받아 적은 말씀</h2>
                {phrases.length ? <ol className="phrases">{phrases.map((p, i) => <li key={i}><input value={p} onChange={e => setPhrases(a => a.map((x, k) => (k === i ? e.target.value : x)))} aria-label={`${i + 1}번째 문장`} /><button className="x" onClick={() => setPhrases(a => a.filter((_, k) => k !== i))}>지우기</button></li>)}</ol>
                  : <p className="empty">아직 받아 적은 말씀이 없어요. 위의 빨간 버튼을 눌러 이야기를 들려주세요.</p>}
                <TypeIn onAdd={t => setPhrases(p => [...p, t])} />
                <div className="row"><button className="btn" onClick={() => setPhrases([])}>처음부터 다시</button><button className="btn" onClick={() => speak(story || '아직 받아 적은 말씀이 없어요.')}>소리내어 읽어주기</button><button className="btn" onClick={() => { setPhrases([EX]); setKind('요리 비법'); }}>예시 넣어보기</button></div>
              </div>

              <div className="card tips"><h2>이렇게 말씀하셔도 돼요</h2>
                <ul><li><b>“영상 만들어 줘”</b> 영상·사진·블로그 글을 만들어요</li><li><b>“방금 거 지워 줘”</b> 마지막 문장만 지워요</li><li><b>“지워 줘”</b> 전부 지워요</li><li><b>“읽어 줘”</b> 받아 적은 글을 읽어 드려요</li><li><b>“올려 줘”</b> 확인 화면에서 바로 올려요</li></ul>
              </div>

              <AdSlot name="voice-bottom" size="320×250" />

              <div className="card">
                <h2>무엇을 만들까요?</h2>
                <div className="outs">{OUTS.map(o => <label key={o.id} className={'out' + (outs[o.id] ? ' on' : '')}><input type="checkbox" checked={outs[o.id]} onChange={e => setOuts(x => ({ ...x, [o.id]: e.target.checked }))} /><b>{o.n}</b><small>{o.d}</small></label>)}</div>
                <h3>어떤 이야기인가요?</h3>
                <div className="chips">{KINDS.map(k => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
                <h3>영상·사진 모양</h3>
                <Chips list={[{ id: 'auto', n: 'AI가 어울리게' }, { id: 'random', n: '매번 다르게' }, { id: 'fixed', n: '지난번과 같게' }]} value={styleMode} onChange={setStyleMode} />
                {provs.length > 0 && outs.video && (
                  <div className="aivid">
                    <label className="check"><input type="checkbox" checked={aiVid} onChange={e => setAiVid(e.target.checked)} /> <span>진짜 움직이는 <b>AI 영상</b>으로 만들기</span></label>
                    {aiVid && <>
                      <p className="note">AI가 장면마다 실제로 움직이는 영상을 만들고, 그 위에 자막·해설·음악을 입혀 드려요. 장면마다 AI 요금이 들고 1~3분씩 걸려요.</p>
                      <h3>어느 AI로 만들까요?</h3>
                      <div className="chips">{provs.map(p => <button key={p.id} className="chip col" aria-pressed={prov?.id === p.id} onClick={() => { setVProv(p.id); if (!p.seconds.includes(vSec)) setVSec(p.seconds[0]); }}><b>{p.name}</b><small>{p.note}</small></button>)}</div>
                      <div className="grid2">
                        <label>장면 하나 길이<select value={vSec} onChange={e => setVSec(Number(e.target.value))}>{(prov?.seconds || [5]).map(x => <option key={x} value={x}>{x}초</option>)}</select></label>
                        <label>AI 영상으로 만들 장면 수<select value={vCount} onChange={e => setVCount(Number(e.target.value))}><option value={1}>첫 장면만 (가장 저렴)</option><option value={3}>3장면</option><option value={5}>5장면</option><option value={0}>전부</option></select></label>
                      </div>
                      <label className="check"><input type="checkbox" checked={vFirst} onChange={e => setVFirst(e.target.checked)} /> 사진·그림을 첫 장면으로 움직이기 <span className="note">(더 자연스러워요)</span></label>
                      <label className="check"><input type="checkbox" checked={clipAudio} onChange={e => setClipAudio(e.target.checked)} /> AI 영상에 들어 있는 소리도 넣기</label>
                      {cfg?.videoAiCode && <label className="grid2"><span>이용 코드 <span className="note">(관리자에게 받은 코드)</span></span><input value={vCode} onChange={e => setVCode(e.target.value.trim())} placeholder="코드 입력" /></label>}
                    </>}
                  </div>
                )}
                <h3>사진 <span className="note">(내 사진을 넣거나, AI가 그림을 그려 드려요)</span></h3>
                <label className="btn file">내 사진 고르기<input type="file" accept="image/*" multiple onChange={e => addPhotos(e.target.files)} /></label>
                <div className="photos">{photos.map((p, i) => <img key={i} src={p.src} alt="" />)}</div>
                {cfg?.image && <>
                  <label className="check"><input type="checkbox" checked={aiImg} onChange={e => setAiImg(e.target.checked)} /> AI가 이야기에 맞는 그림 그리기</label>
                  {aiImg && <Chips list={IMAGE_STYLES} value={imgStyle} onChange={setImgStyle} />}
                </>}
              </div>

              <div className="card">
                <h2>어디에 올릴까요?</h2>
                <div className="connect">
                  {platformOn && <div className={'acct' + (targets.app ? ' on' : '')}>
                    <label className="check"><input type="checkbox" checked={targets.app} onChange={e => setTargets(t => ({ ...t, app: e.target.checked }))} /> 우리 앱 피드 <small className="note">(이웃들에게 보여주기)</small></label>
                    {user ? <span className="ok">로그인됨</span> : <Link className="btn fill" href="/login?next=/make">로그인</Link>}
                  </div>}
                  <div className={'acct' + (targets.yt ? ' on' : '')}>
                    <label className="check"><input type="checkbox" checked={targets.yt} disabled={!outs.video} onChange={e => setTargets(t => ({ ...t, yt: e.target.checked }))} /> 유튜브 쇼츠 <small className="note">(영상)</small></label>
                    {!cfg?.youtube ? <span className="note">관리자 설정 필요</span> : yt ? <span className="ok">연결됨 <button className="link" onClick={() => { ytDisconnect(); setYt(false); }}>끊기</button></span> : <button className="btn fill" onClick={connectYt}>구글 계정 연결</button>}
                  </div>
                  <div className={'acct' + (targets.igReel || targets.igCards ? ' on' : '')}>
                    <label className="check"><input type="checkbox" checked={targets.igReel} disabled={!outs.video} onChange={e => setTargets(t => ({ ...t, igReel: e.target.checked }))} /> 인스타 릴스 <small className="note">(영상)</small></label>
                    <label className="check"><input type="checkbox" checked={targets.igCards} disabled={!outs.cards} onChange={e => setTargets(t => ({ ...t, igCards: e.target.checked }))} /> 인스타 카드뉴스 <small className="note">(사진)</small></label>
                    {!cfg?.instagram ? <span className="note">관리자 설정 필요</span> : ig.connected ? <span className="ok">@{ig.username} <button className="link" onClick={() => igLogout().then(() => setIg({ connected: false }))}>끊기</button></span> : <button className="btn fill" onClick={() => igLogin(() => igStatus().then(setIg))}>인스타그램 연결</button>}
                  </div>
                </div>
                {outs.blog && <p className="note">네이버 블로그는 글과 사진을 다 만들어 드리고, 붙여넣기 순서를 안내해 드려요.</p>}
                <label className="check big-check"><input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /> 말만 하면 끝까지 자동으로 올리기 <span className="note">(다 만들어지면 10초 뒤 저절로 업로드)</span></label>
                <div className="grid2">
                  <label>유튜브 공개 범위<select value={privacy} onChange={e => setPrivacy(e.target.value)}><option value="public">모두 공개</option><option value="unlisted">링크가 있는 사람만</option><option value="private">나만 보기</option></select></label>
                  <label>채널 이름 (영상·사진 아래)<input value={brand} onChange={e => setBrand(e.target.value.slice(0, 20))} placeholder="예) 순자할머니 부엌" /></label>
                </div>
                {cfg?.tts && <label className="check"><input type="checkbox" checked={narrate} onChange={e => setNarrate(e.target.checked)} /> 영상에 목소리 해설 넣기</label>}
              </div>

              <button className="big hot" disabled={story.trim().length < 10 || !!busy} onClick={makeAll}>이 이야기로 만들기</button>

              {hist.length > 0 && <div className="card hist"><h2>지난번에 만든 이야기</h2>{hist.map((h, i) => <button key={i} onClick={() => { setVid(h.vid); setCards(h.cards); setBlog(h.blog); setPhrases(h.phrases || []); setAi([]); setClips([]); setClipInfo([]); setResult(null); setTab(h.vid ? 'video' : h.cards ? 'cards' : 'blog'); setStep(2); }}>{h.d} · {h.t}</button>)}</div>}
            </div></div>
          </section>
        )}

        {step === 2 && hasContent && (
          <section className="band"><div className="wrap">
            {countdown > 0 && <div className="countdown" role="status"><span><b>{countdown}</b>초 뒤에 자동으로 완성하고 올려요</span><button className="btn" onClick={cancelCountdown}>멈춤 (고칠게요)</button></div>}
            <div className="tabs" role="tablist">
              {OUTS.filter(o => ({ video: vid, cards, blog })[o.id] && outs[o.id]).map(o => <button key={o.id} role="tab" aria-selected={tab === o.id} onClick={() => setTab(o.id)}>{o.n}</button>)}
            </div>
            {vid && outs.video && <VideoTab vid={vid} setVid={setVid} look={look} setLook={setLook} images={images} brand={brand} cvRef={cv} show={tab === 'video'} clips={clips} clipInfo={clipInfo} canClip={!!prov && aiVid} onRemake={remakeClip} busy={!!busy} />}
            {cards && outs.cards && <CardsTab cards={cards} setCards={setCards} look={look} setLook={setLook} images={images} brand={brand} show={tab === 'cards'} />}
            {blog && outs.blog && <BlogTab blog={blog} setBlog={setBlog} look={look} images={images} brand={brand} show={tab === 'blog'} />}
            <button className="big hot" disabled={!!busy} onClick={() => startFinish(true)}>모두 완성하고 올리기</button>
            <p className="note center">“올려 줘” 라고 말씀하셔도 됩니다 · <button className="link" onClick={() => setStep(1)}>다시 말하기</button></p>
          </div></section>
        )}

        {step === 3 && result && (
          <section className="band"><div className="wrap">
            <h2 className="done-title">{[result.yt, result.igReel, result.igCards].some(r => r?.url) ? '올리기 끝났어요!' : '다 완성됐어요!'}</h2>
            <div className="results">
              {result.app && (result.app.url ? <div className="res ok"><b>우리 앱 피드에 {result.app.count}개 올라갔어요</b><Link className="btn fill" href={result.app.url}>보러 가기</Link></div>
                : <div className="res bad"><b>우리 앱: {result.app.error}</b>{result.app.login && <Link className="btn fill" href="/login?next=/make">로그인</Link>}</div>)}
              {result.yt && <Res name="유튜브 쇼츠" r={result.yt} onRetry={() => retry('yt')} note={result.yt.privacy === 'private' && privacy !== 'private' ? '아직 ‘나만 보기’로 올라갔어요. 관리자가 유튜브 API 심사를 받으면 공개로 올라갑니다.' : ''} />}
              {result.igReel && <Res name="인스타 릴스" r={result.igReel} onRetry={() => retry('igReel')} />}
              {result.igCards && <Res name="인스타 카드뉴스" r={result.igCards} onRetry={() => retry('igCards')} />}
            </div>
            {result.video && <div className="card"><h2>영상</h2><div className="preview"><div className="screen"><video src={videoUrl} controls playsInline /></div><div><button className="big" onClick={() => saveSome([result.files[0]])}>영상 저장하기</button></div></div></div>}
            {result.cards && <div className="card"><h2>카드뉴스 사진 {result.cards.length}장</h2><div className="cardstrip">{cardUrls.map((u, i) => <div className="cardthumb" key={i}><img src={u} alt={`카드 ${i + 1}`} /></div>)}</div><button className="big" onClick={() => saveSome(result.cards, '카드뉴스.zip')}>카드뉴스 사진 저장하기</button></div>}
            {result.blogImgs && blog && <BlogHelper blog={blog} onSaveImages={() => saveSome(result.blogImgs, '블로그사진.zip')} flash={flash} />}
            <AdSlot name="done" size="320×250" />
            <button className="big" onClick={() => saveSome(result.files, `${safe(vid?.title || blog?.title)}_전체.zip`)}>전부 한 번에 저장 (영상·사진·글)</button>
            {flash && !result.blogImgs && <p className="note center">{flash}</p>}
            <button className="big outline" onClick={reset}>새 이야기 만들기</button>
          </div></section>
        )}
      </div>
      <footer className="band"><a href="/privacy">개인정보처리방침</a> · <a href="/terms">이용약관</a><br />AI가 다듬은 글은 올리기 전에 한 번 확인해 주세요</footer>
    </Shell>
  );
}

function Res({ name, r, onRetry, note }) {
  if (r.url) return <div className="res ok"><b>{name}에 올라갔어요</b><a className="btn fill" href={r.url} target="_blank" rel="noopener">보러 가기</a>{note && <p className="note">{note}</p>}</div>;
  return <div className="res bad"><b>{name}: {r.error}</b>{r.retry && <button className="btn fill" onClick={onRetry}>다시 올리기</button>}</div>;
}

function TypeIn({ onAdd }) {
  const [v, setV] = useState('');
  return (
    <form className="typein" onSubmit={e => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV(''); } }}>
      <input value={v} onChange={e => setV(e.target.value)} placeholder="손으로 쓰셔도 돼요" aria-label="직접 입력" />
      <button className="btn">넣기</button>
    </form>
  );
}
