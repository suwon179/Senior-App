import { NextResponse } from 'next/server';
import { askClaudeJSON, writerReady } from '@/lib/claude';
import { PROMPTS, VIDEO_STYLES, MOODS } from '@/lib/prompts';
export const maxDuration = 120;

const S = (v, n) => String(v ?? '').slice(0, n);
const arr = (v) => (Array.isArray(v) ? v : []);

// type: video | cards | blog — 화면에서 세 가지를 동시에(병렬) 요청합니다
export async function POST(req) {
  if (!writerReady()) return NextResponse.json({ error: 'AI 키가 설정되지 않았어요 (GEMINI_API_KEY — 무료)' }, { status: 500 });
  const { type, story = '', kind = '일상 이야기' } = await req.json().catch(() => ({}));
  if (!PROMPTS[type]) return NextResponse.json({ error: 'bad type' }, { status: 400 });
  const s = String(story).trim().slice(0, 6000);
  if (s.length < 10) return NextResponse.json({ error: '이야기가 너무 짧아요' }, { status: 400 });
  try {
    const d = await askClaudeJSON(PROMPTS[type]({ story: s, kind: S(kind, 30) }), type === 'blog' ? 4000 : 3000);
    if (type === 'video') {
      if (!arr(d.scenes).length) throw Object.assign(new Error('대본이 비어 있어요. 다시 해 주세요.'), { status: 502 });
      return NextResponse.json({
        title: S(d.title || '나의 이야기', 40),
        style: VIDEO_STYLES.includes(d.style) ? d.style : 'caption',
        mood: MOODS.includes(d.mood) ? d.mood : 'calm',
        scenes: arr(d.scenes).slice(0, 10).map(x => ({ text: S(x.text, 60), narration: S(x.narration || x.text, 300), image_prompt: S(x.image_prompt, 400), video_prompt: S(x.video_prompt || x.image_prompt, 600) })),
        youtube: { title: S(d.youtube?.title || d.title, 100), description: S(d.youtube?.description, 4500), tags: arr(d.youtube?.tags).map(t => S(t, 40)).slice(0, 15) },
        instagram: { caption: S(d.instagram?.caption, 2100) }
      });
    }
    if (type === 'cards') {
      if (!arr(d.items).length) throw Object.assign(new Error('카드뉴스가 비어 있어요.'), { status: 502 });
      return NextResponse.json({
        cover: { title: S(d.cover?.title, 30), sub: S(d.cover?.sub, 40), image_prompt: S(d.cover?.image_prompt, 400) },
        items: arr(d.items).slice(0, 8).map(x => ({ head: S(x.head, 30), body: S(x.body, 120), image_prompt: S(x.image_prompt, 400) })),
        end: { text: S(d.end?.text, 50) },
        caption: S(d.caption, 2100)
      });
    }
    if (!arr(d.sections).length) throw Object.assign(new Error('블로그 글이 비어 있어요.'), { status: 502 });
    return NextResponse.json({
      title: S(d.title, 60), intro: S(d.intro, 800),
      sections: arr(d.sections).slice(0, 6).map(x => ({ heading: S(x.heading, 40), body: S(x.body, 1500), image_prompt: S(x.image_prompt, 400) })),
      outro: S(d.outro, 600), tags: arr(d.tags).map(t => S(t, 30).replace(/^#/, '')).slice(0, 30)
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || '실패' }, { status: e.status || 500 });
  }
}
