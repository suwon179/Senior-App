// AI 글쓰기 (서버 전용)
//  1순위: Google Gemini 무료 등급 (GEMINI_API_KEY) — 카드 등록 없이 무료, 하루 사용량 제한 있음
//  2순위: Anthropic Claude (ANTHROPIC_API_KEY) — 유료, 품질 우선일 때
// AI_WRITER=gemini|anthropic 로 강제 선택 가능
const GEMINI_MODELS = () => [process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash'].filter((v, i, a) => a.indexOf(v) === i);

export const writerReady = () => !!(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);
const pick = () => process.env.AI_WRITER || (process.env.GEMINI_API_KEY ? 'gemini' : 'anthropic');

function parse(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  try { return JSON.parse(m ? m[0] : text); } catch { const e = new Error('AI 답변을 읽지 못했어요. 다시 눌러 주세요.'); e.status = 502; throw e; }
}
const busy = () => Object.assign(new Error('오늘 무료 AI 사용량이 많아요. 1분 뒤(또는 내일) 다시 해 주세요.'), { status: 429 });

async function gemini(prompt) {
  let last;
  for (const model of GEMINI_MODELS()) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.9 } })
    });
    if (r.ok) {
      const j = await r.json();
      const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      if (text) return parse(text);
      last = new Error('AI가 빈 답을 줬어요. 다시 해 주세요.');
      continue;
    }
    const t = await r.text(); console.error('gemini', model, r.status, t.slice(0, 300));
    last = r.status === 429 ? busy() : Object.assign(new Error('AI가 글을 만들지 못했어요.'), { status: 502 });
    if (![404, 429, 503].includes(r.status)) break; // 다른 모델로 넘어가 볼 만한 오류만 재시도
  }
  throw last;
}

async function anthropic(prompt, maxTokens) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] })
  });
  if (!r.ok) { console.error('anthropic', r.status, await r.text()); throw r.status === 429 || r.status === 529 ? busy() : Object.assign(new Error('AI가 글을 만들지 못했어요.'), { status: 502 }); }
  const j = await r.json();
  return parse((j.content || []).map(c => c.text || '').join(''));
}

export async function askClaudeJSON(prompt, maxTokens = 3000) {
  if (pick() === 'gemini' && process.env.GEMINI_API_KEY) return gemini(prompt);
  if (process.env.ANTHROPIC_API_KEY) return anthropic(prompt, maxTokens);
  throw Object.assign(new Error('AI 키가 설정되지 않았어요 (GEMINI_API_KEY 무료)'), { status: 500 });
}
