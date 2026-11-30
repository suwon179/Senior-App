'use client';
import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * 음성인식 훅 — 이 앱의 주력 입력 방식
 * 1순위: 브라우저 내장 음성인식(크롬·엣지·삼성인터넷·사파리) — 실시간 자막, 무료
 * 2순위: 내장 음성인식이 없으면 녹음 → 서버(/api/transcribe)에서 글자로 변환
 * - 크롬은 몇 초 조용하면 스스로 멈추므로, 사용자가 끄기 전까지 자동으로 다시 켭니다.
 */
export function useSpeech({ onFinal, serverStt }) {
  const [mode, setMode] = useState(null); // 'web' | 'server' | 'none'
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const [level, setLevel] = useState(0);
  const rec = useRef(null), want = useRef(false), cb = useRef(onFinal), media = useRef(null), meter = useRef(null);
  cb.current = onFinal;

  useEffect(() => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (SR) setMode('web');
    else if (serverStt && typeof MediaRecorder !== 'undefined') setMode('server');
    else setMode(serverStt === undefined ? null : 'none');
  }, [serverStt]);

  const startMeter = async (stream) => {
    try {
      const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 256;
      ac.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); setLevel(Math.min(1, m / 60)); meter.current.raf = requestAnimationFrame(tick); };
      meter.current = { ac, stream, raf: 0 }; tick();
    } catch {}
  };
  const stopMeter = () => { const m = meter.current; if (!m) return; cancelAnimationFrame(m.raf); m.ac.close().catch(() => {}); m.stream.getTracks().forEach(t => t.stop()); meter.current = null; setLevel(0); };

  const startWeb = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (e) => {
      let tmp = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) cb.current?.(res[0].transcript.trim()); else tmp += res[0].transcript;
      }
      setInterim(tmp);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { want.current = false; setError('마이크 사용을 허용해 주세요. 주소창 왼쪽 자물쇠 → 마이크 → 허용'); }
      else if (e.error === 'network') setError('인터넷 연결을 확인해 주세요.');
    };
    r.onend = () => { setInterim(''); if (want.current === 'paused') return; if (want.current) { try { r.start(); } catch { setTimeout(() => want.current && startWeb(), 300); } } else { setListening(false); stopMeter(); } };
    rec.current = r;
    try { r.start(); } catch {}
  }, []);

  const start = useCallback(async () => {
    setError('');
    if (mode === 'web') {
      want.current = true; setListening(true); startWeb();
      // 소리 크기 표시는 컴퓨터에서만 (휴대폰은 마이크를 두 곳에서 동시에 쓰면 음성인식이 끊길 수 있음)
      if (!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) navigator.mediaDevices?.getUserMedia?.({ audio: true }).then(startMeter).catch(() => {});
      return;
    }
    if (mode === 'server') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
        const mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : {});
        const parts = [];
        mr.ondataavailable = e => e.data.size && parts.push(e.data);
        mr.onstop = async () => {
          stream.getTracks().forEach(t => t.stop()); stopMeter();
          setInterim('말씀을 글자로 바꾸는 중이에요…');
          const blob = new Blob(parts, { type: mr.mimeType || 'audio/webm' });
          const fd = new FormData(); fd.append('audio', blob, blob.type.includes('mp4') ? 'voice.m4a' : 'voice.webm');
          try {
            const r = await fetch('/api/transcribe', { method: 'POST', body: fd });
            const j = await r.json();
            if (j.text) cb.current?.(j.text.trim()); else setError(j.error || '글자로 바꾸지 못했어요.');
          } catch { setError('인터넷 연결을 확인해 주세요.'); }
          setInterim(''); setListening(false);
        };
        media.current = mr; mr.start(); setListening(true);
        startMeter(stream.clone());
        // 서버 업로드 한도 때문에 3분이 지나면 자동으로 끊어 변환합니다
        setTimeout(() => mr.state === 'recording' && mr.stop(), 180000);
      } catch { setError('마이크 사용을 허용해 주세요.'); }
      return;
    }
    setError('이 브라우저는 음성인식을 지원하지 않아요. 크롬이나 삼성인터넷으로 열어 주세요.');
  }, [mode, startWeb]);

  const stop = useCallback(() => {
    want.current = false;
    if (mode === 'web') { try { rec.current?.stop(); } catch {} setListening(false); stopMeter(); }
    if (mode === 'server' && media.current?.state === 'recording') media.current.stop();
  }, [mode]);

  // 앱이 안내 음성을 말할 때는 잠깐 귀를 막아, 자기 목소리를 받아 적지 않게 합니다
  const pause = useCallback(() => { if (mode === 'web' && want.current) { want.current = 'paused'; try { rec.current?.abort(); } catch {} } }, [mode]);
  const resume = useCallback(() => { if (want.current === 'paused') { want.current = true; startWeb(); } }, [startWeb]);

  useEffect(() => () => { want.current = false; try { rec.current?.abort(); } catch {} stopMeter(); }, []);
  return { mode, listening, interim, error, level, start, stop, pause, resume };
}

/** 안내 음성 (브라우저 내장 한국어 음성) */
export function say(text, { onStart, onEnd } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) { onEnd?.(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR'; u.rate = 0.92;
  const v = window.speechSynthesis.getVoices().find(v => v.lang?.startsWith('ko'));
  if (v) u.voice = v;
  u.onstart = () => onStart?.(); u.onend = () => onEnd?.(); u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

/** 음성 명령 — 문장 끝에 붙은 명령을 찾아냅니다 */
const CMDS = [
  { cmd: 'make', re: /(영상\s*(으로)?\s*만들어\s*(줘|주세요|주라|봐)|영상\s*만들기|이걸로\s*만들어\s*(줘|주세요))[\s.!?]*$/ },
  { cmd: 'upload', re: /((유튜브|인스타|인스타그램)?\s*(에)?\s*올려\s*(줘|주세요|주라)|업로드\s*해\s*(줘|주세요))[\s.!?]*$/ },
  { cmd: 'clear', re: /^(다\s*)?(지워\s*(줘|주세요)|처음부터\s*(다시)?(\s*할게요|\s*할래)?)[\s.!?]*$/ },
  { cmd: 'undo', re: /^(방금\s*(거|것)?\s*(지워|취소)\s*(줘|주세요)?|한\s*줄\s*지워\s*(줘|주세요)?)[\s.!?]*$/ },
  { cmd: 'read', re: /^(읽어\s*(줘|주세요)|다시\s*읽어\s*(줘|주세요))[\s.!?]*$/ },
  { cmd: 'stop', re: /^(그만|끝|멈춰)(\s*(할게요|해\s*줘|주세요))?[\s.!?]*$/ }
];
export function parseCommand(phrase) {
  for (const c of CMDS) {
    const m = phrase.match(c.re);
    if (m) return { cmd: c.cmd, rest: phrase.slice(0, m.index).trim() };
  }
  return { cmd: null, rest: phrase };
}
