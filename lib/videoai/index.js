// AI 영상 연결 목록 — 여기에 등록된 AI 중 키가 설정된 것만 화면에 나타납니다
import runway from './providers/runway';
import fal from './providers/fal';
import gemini from './providers/gemini';
import custom from './providers/custom';
// import myai from './providers/myai';   ← 새 AI를 코드로 추가하면 여기에 등록

export const PROVIDERS = [runway, fal, gemini, custom];

export const getProvider = (id) => PROVIDERS.find(p => p.id === id && p.configured());

export function listProviders() {
  const def = process.env.VIDEO_AI_DEFAULT;
  return PROVIDERS.filter(p => p.configured())
    .map(p => ({ id: p.id, name: p.name, note: p.note(), seconds: p.seconds() }))
    .sort((a, b) => (a.id === def ? -1 : b.id === def ? 1 : 0));
}

/** 유료 API 보호: VIDEO_AI_ACCESS_CODE 가 있으면 화면에서 입력한 코드와 맞아야 합니다 */
export function checkAccess(req) {
  const code = process.env.VIDEO_AI_ACCESS_CODE;
  return !code || req.headers.get('x-access-code') === code;
}
