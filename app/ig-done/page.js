'use client';
import { useEffect } from 'react';
export default function IgDone() {
  useEffect(() => {
    try { window.opener?.postMessage('ig-connected', location.origin); } catch {}
    setTimeout(() => { window.close(); if (!window.closed) location.href = '/make?ig=connected'; }, 600);
  }, []);
  return <main className="band wrap"><h1 style={{ color: 'var(--ink)' }}>인스타그램이 연결됐어요</h1><p>이 창은 저절로 닫힙니다.</p></main>;
}
