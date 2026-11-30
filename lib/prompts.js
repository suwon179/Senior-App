// AI에게 보내는 지시문 — 영상 / 카드뉴스 / 네이버 블로그
export const VIDEO_STYLES = ['caption', 'cinema', 'card', 'typewriter', 'letter', 'recipe'];
export const MOODS = ['calm', 'bright', 'warm'];

const COMMON = (kind) => `당신은 시니어 크리에이터를 돕는 콘텐츠 편집자입니다. 아래는 어르신이 말로 들려준 이야기를 음성인식으로 받아 적은 글입니다(받아쓰기 오류가 있을 수 있으니 문맥에 맞게 바로잡으세요).
- 이야기 종류: ${kind}
- 어르신의 말투와 따뜻한 느낌을 살리세요. 이야기에 없는 사실·수치·효능을 지어내지 마세요. 건강·의학 효능은 단정하지 마세요.
- image_prompt는 그 장면을 그릴 그림 설명(영어 1문장). 실존 인물·상표·글자는 넣지 마세요.
- video_prompt는 AI 영상용 설명(영어 1~2문장): 무엇이 어떻게 움직이는지, 카메라 움직임(slow push-in, gentle pan 등), 빛과 분위기. 화면 속 글자·자막은 넣지 마세요.
JSON 한 개만 출력하세요. 다른 말은 쓰지 마세요.`;

export const PROMPTS = {
  video: ({ story, kind }) => `${COMMON(kind)}
이 이야기를 유튜브 쇼츠·인스타그램 릴스용 세로 영상(30~50초)으로 만듭니다.
- scenes 5~8개. text는 화면 자막(30자 이내), narration은 해설(1~2문장, 어르신 말투).
- 첫 장면은 시선을 끄는 한 줄, 마지막은 짧은 인사와 구독·좋아요 부탁.
- style은 이야기에 가장 어울리는 영상 형식 하나: caption(자막 중심), cinema(그림·사진 영화풍), card(카드 넘기기), typewriter(타자기 글씨), letter(손편지), recipe(단계별 방법 — 요리·만들기·순서가 있는 이야기).
- mood는 배경음악 분위기: calm(잔잔), bright(경쾌), warm(따뜻).
- 유튜브 제목은 #Shorts 포함 70자 이내. 릴스 글은 2~4줄 + 해시태그 10개 이내.
{"title":"첫 화면 제목 14자 이내","style":"...","mood":"...","scenes":[{"text":"...","narration":"...","image_prompt":"...","video_prompt":"..."}],"youtube":{"title":"...","description":"3~6줄 설명 + 해시태그","tags":["..."]},"instagram":{"caption":"..."}}

이야기:
"""${story}"""`,

  cards: ({ story, kind }) => `${COMMON(kind)}
이 이야기를 인스타그램 카드뉴스(사진 여러 장 넘겨 보는 게시물)로 만듭니다.
- cover: 첫 장. title은 15자 이내로 궁금하게, sub는 20자 이내.
- items: 4~7장. head는 12자 이내 핵심, body는 2~3문장(60자 이내) — 이야기 속 구체적인 방법·경험을 담으세요.
- end: 마지막 장 한마디(25자 이내).
- caption: 인스타그램 글 3~5줄 + 해시태그 10개 이내.
{"cover":{"title":"...","sub":"...","image_prompt":"..."},"items":[{"head":"...","body":"...","image_prompt":"..."}],"end":{"text":"..."},"caption":"..."}

이야기:
"""${story}"""`,

  blog: ({ story, kind }) => `${COMMON(kind)}
이 이야기를 네이버 블로그 글로 씁니다. 검색에 잘 걸리고, 읽기 편한 글이어야 합니다.
- 1인칭 어르신 말투(“~했지요”, “~해요”), 분량 1500~2200자.
- title: 사람들이 검색할 핵심어를 앞쪽에 넣은 제목 30자 이내.
- intro: 2~3문장 인사·도입. sections: 3~5개, 각 heading은 소제목(20자 이내), body는 3~6문장(줄바꿈은 \\n). 이야기에 순서가 있으면 단계별로 자세히.
- 각 section의 image_prompt는 그 단락에 넣을 사진 설명(영어 1문장).
- outro: 마무리 인사 2문장 + 공감·댓글 부탁 한 줄. tags: 네이버 태그 10개(# 없이).
{"title":"...","intro":"...","sections":[{"heading":"...","body":"...","image_prompt":"..."}],"outro":"...","tags":["..."]}

이야기:
"""${story}"""`
};
