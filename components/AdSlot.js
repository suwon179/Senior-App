'use client';
import { useEffect, useRef } from 'react';

/**
 * 광고 자리
 *  - NEXT_PUBLIC_ADSENSE_CLIENT + 슬롯 ID가 있으면 → 구글 애드센스
 *  - 없고 자체 광고(이미지/링크)가 있으면 → 자체 배너
 *  - 둘 다 없으면 → "광고 자리" 안내 박스 (NEXT_PUBLIC_SHOW_AD_PLACEHOLDER=false 로 숨김)
 * 어르신 오클릭 방지를 위해 버튼과 충분히 떨어뜨리고 "광고" 표시를 항상 붙입니다.
 */
const SLOTS = {
  'voice-top': process.env.NEXT_PUBLIC_AD_SLOT_VOICE_TOP,
  'voice-bottom': process.env.NEXT_PUBLIC_AD_SLOT_VOICE_BOTTOM,
  waiting: process.env.NEXT_PUBLIC_AD_SLOT_WAITING,
  done: process.env.NEXT_PUBLIC_AD_SLOT_DONE,
  feed: process.env.NEXT_PUBLIC_AD_SLOT_FEED
};
const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const HOUSE = { img: process.env.NEXT_PUBLIC_HOUSE_AD_IMAGE, link: process.env.NEXT_PUBLIC_HOUSE_AD_LINK, text: process.env.NEXT_PUBLIC_HOUSE_AD_TEXT };
// 광고가 없을 때 '광고 자리' 상자: 기본은 숨김 (무료 운영 중에는 광고 없음 — README 참고)
const SHOW_PH = process.env.NEXT_PUBLIC_SHOW_AD_PLACEHOLDER === 'true';

export default function AdSlot({ name, size = '320×100' }) {
  const ref = useRef(null);
  const slot = SLOTS[name];
  useEffect(() => {
    if (!CLIENT || !slot || !ref.current || ref.current.dataset.done) return;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); ref.current.dataset.done = '1'; } catch {}
  }, [slot]);

  if (CLIENT && slot) return (
    <aside className="ad" aria-label="광고"><span className="ad-tag">광고</span>
      <ins ref={ref} className="adsbygoogle" style={{ display: 'block' }} data-ad-client={CLIENT} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
  if (HOUSE.img || HOUSE.text) return (
    <aside className="ad" aria-label="광고"><span className="ad-tag">광고</span>
      <a className="house" href={HOUSE.link || '#'} target="_blank" rel="noopener sponsored">
        {HOUSE.img ? <img src={HOUSE.img} alt={HOUSE.text || '광고'} /> : null}
        {HOUSE.text ? <span>{HOUSE.text}</span> : null}
      </a>
    </aside>
  );
  if (!SHOW_PH) return null;
  return <aside className="ad ph" aria-label="광고 자리"><span className="ad-tag">광고</span><span>광고 자리 · {name} · {size}</span></aside>;
}
