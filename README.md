# 말하면 영상 (Senior Voice Studio)

> **배포 방법은 [DEPLOY.md](DEPLOY.md)** — 카드 등록 없이 0원으로 운영하는 구성입니다.

## 우리 앱 = 시니어용 SNS
| 화면 | 주소 | 내용 |
|---|---|---|
| 홈(피드) | `/` | 모든 이야기 / 이웃 소식, 영상 자동재생(소리 버튼), 사진 넘기기, 블로그 글, 좋아요·댓글(말로도)·보내기·읽어주기·신고, 5개마다 광고 자리 |
| 만들기 | `/make` | 말로 이야기 → 영상·카드뉴스·블로그 → 우리 앱·유튜브·인스타 자동 업로드 |
| 알림 | `/alerts` | 내 이야기의 좋아요·댓글, 새 이웃 |
| 프로필 | `/u/[id]` | 이웃 맺기, 이야기 목록 |
| 게시물 | `/p/[id]` | 카톡 공유 시 제목·사진 미리보기 |
| 내 정보 | `/me` | 닉네임·사진·소개, 로그아웃, 회원 탈퇴 |
| 로그인 | `/login` | 카카오·구글 (비밀번호 없음) |

데이터베이스 설계와 보안 규칙: `supabase/schema.sql` (누구나 보기, 내 것만 쓰기·지우기, 좋아요·댓글 수 자동 계산, 신고 5번이면 자동 숨김)

### 0원 구성
| 기능 | 무료로 쓰는 곳 |
|---|---|
| 음성인식 | 브라우저 내장 |
| AI 글쓰기 | Google Gemini 무료 등급 (`GEMINI_API_KEY`) |
| AI 그림 | Cloudflare Workers AI 무료 (`CLOUDFLARE_*`) |
| 영상 제작 | 브라우저 안에서 (서버 비용 없음) |
| 회원·게시물·사진 | Supabase 무료 |
| 영상 보관 | 유튜브 (공개 영상은 유튜브 플레이어로 표시 → 저장 공간 0) |
| 인스타 업로드용 임시 파일 | Supabase (게시 후 바로 삭제) |
| 호스팅 | Vercel Hobby (비상업 개인 용도) |
| 유료라서 꺼지는 것 | AI 목소리 해설(OpenAI), 진짜 움직이는 AI 영상, Claude 글쓰기 — 키를 넣으면 켜짐 |

---


어르신이 **말로 이야기만 하면** → AI가 한 번에 **영상 · 카드뉴스 사진 · 네이버 블로그 글(+사진)** 을 만들어 → **유튜브·인스타그램에 자동으로 올려 주는** 웹앱입니다.

```
🎤 말하기 → ✍️ AI가 3가지 동시 작성 → 🎨 AI 그림 → 🎬 영상 / 🖼 카드뉴스 / 📝 블로그 → ⬆️ 자동 업로드
```

| 만드는 것 | 내용 | 올리는 곳 |
|---|---|---|
| 영상 | 1080×1920 MP4, 형식 6종(자막형·영화형·카드 넘기기·타자기·손편지·단계별) × 색 4종 × 음악 3종 × 장면 전환 3종 | 유튜브 쇼츠, 인스타 릴스 (자동) |
| 카드뉴스 | 1080×1350 JPEG 5~9장, 모양 4종(큼직한 글씨·사진 위 글씨·메모지·깔끔한 정보형) | 인스타 사진 여러 장 게시물 (자동) |
| 네이버 블로그 | 1500~2200자 검색형 글(제목·소제목·태그) + 대표사진 1장 + 소제목별 사진 | 붙여넣기 도우미 (아래 참고) |
| **AI 영상** | 장면마다 **진짜 움직이는 AI 영상**(Runway·fal.ai·Gemini Omni·사용자 정의 AI)을 만들어, 그 위에 자막·해설·음악을 합성한 최종 MP4 | 유튜브·릴스 (자동) |
| AI 그림 | 이야기 장면을 그린 그림(수채화·사진풍·동화책·수묵화) — 영상·카드·블로그에 함께 사용 | — |

**모양 다양하게**: ‘AI가 어울리게’(이야기 종류에 맞게 AI가 형식·음악 선택) / ‘매번 다르게’(무작위) / ‘지난번과 같게’ 중 선택. 확인 화면에서 ‘아무거나’ 버튼으로 바로 섞을 수도 있습니다.

## 🎬 AI 영상 (진짜 움직이는 영상)

```
이야기 → AI 대본(장면별 video_prompt) → [AI 그림을 첫 장면으로] → 영상 AI가 장면별 클립 생성(동시 3개)
      → 클립을 Vercel Blob에 보관 → 브라우저가 클립 + 자막 + 해설 + 음악을 합성 → 최종 MP4 → 업로드
```

- 화면 ‘무엇을 만들까요?’ 아래 **“진짜 움직이는 AI 영상으로 만들기”** 에서 AI·장면 길이·장면 수(1/3/5/전부)를 고릅니다.
- AI 영상이 된 장면은 그 위에 자막이 올라가고, 안 된 장면은 그림·사진으로 자연스럽게 채워집니다.
- 장면별 **“AI 영상 다시 만들기”** 버튼, 기다리는 동안 **“기다리지 않고 진행”** 버튼이 있습니다.
- 기다리는 동안 **대기 광고 자리**가 보입니다(1~3분이라 광고 노출이 가장 긴 구간).

### 연결된 AI
| AI | 환경변수 | 특징 |
|---|---|---|
| **Runway** | `RUNWAYML_API_SECRET`, `RUNWAY_VIDEO_MODEL` | gen4.5 기본. veo3.1·seedance2 등도 모델 이름만 바꿔 사용 |
| **fal.ai** | `FAL_KEY`, `FAL_VIDEO_MODEL_I2V/T2V` | 키 하나로 Kling·Luma·Hailuo·Wan 등 다수 모델. 모델 주소만 교체 |
| **Google Gemini Omni** | `GEMINI_API_KEY`, `GEMINI_VIDEO_MODEL` | 소리까지 생성. (Gemini API의 Veo Preview는 2026-10-22 종료되어 Omni로 연결) |
| **사용자 정의** | `CUSTOM_VIDEO_*` | 코드 수정 없이 다른 AI 연결 |

> OpenAI Sora 영상 API는 2026-09-24 종료되어 넣지 않았습니다.

### 다른 AI 연결하기
**방법 1 — 환경변수만으로 (코드 수정 없음)**
대부분의 영상 AI는 `작업 시작(POST) → 상태 확인(GET) → 완료 시 영상 주소` 구조라 아래처럼 연결됩니다.
```env
CUSTOM_VIDEO_NAME=내 영상 AI
CUSTOM_VIDEO_START_URL=https://api.example.com/v1/videos
CUSTOM_VIDEO_HEADERS={"Authorization":"Bearer sk-xxxx"}
CUSTOM_VIDEO_BODY={"model":"video-1","prompt":"{{prompt}}","image":"{{image}}","duration":"{{seconds}}","aspect_ratio":"{{aspect}}"}
CUSTOM_VIDEO_ID_PATH=id                     # 시작 응답에서 작업 ID 위치 (예: data.task_id)
CUSTOM_VIDEO_STATUS_URL=https://api.example.com/v1/videos/{{id}}
CUSTOM_VIDEO_STATE_PATH=status              # 상태 값 위치 (예: data.task_status)
CUSTOM_VIDEO_DONE_VALUES=succeeded,completed
CUSTOM_VIDEO_FAIL_VALUES=failed
CUSTOM_VIDEO_URL_PATH=output.video_url      # 비우면 응답에서 .mp4 주소를 자동으로 찾음
CUSTOM_VIDEO_SECONDS=5,10
```
- `{{prompt}}` 장면 설명(영어), `{{image}}` 첫 장면 사진(data:image/jpeg;base64,… — 없으면 그 칸은 빠짐), `{{seconds}}` 길이(숫자), `{{aspect}}` 9:16
- 시작하자마자 영상 주소를 주는 AI는 `CUSTOM_VIDEO_STATUS_URL`을 비우세요.

**방법 2 — 코드로 추가 (인증 방식이 특이한 AI)**
1. `lib/videoai/providers/_template.js` 를 복사해 `providers/내AI.js` 로 저장
2. `start()`(작업 시작)와 `status()`(상태 확인) 두 함수만 그 AI 문서대로 채움
3. `lib/videoai/index.js` 의 `PROVIDERS` 에 추가 → 화면·합성·업로드는 자동으로 연결

### 주의 (꼭 읽어 주세요)
- **요금**: AI 영상은 장면(클립)마다 요금이 듭니다. 공개 서비스로 열면 누구나 키를 쓰게 되므로 `VIDEO_AI_ACCESS_CODE`(이용 코드)를 꼭 설정하거나 장면 수를 ‘첫 장면만’으로 두세요.
- **시간 제한**: 시작 요청은 최대 300초(`maxDuration`)까지 기다립니다. Vercel 무료(Hobby)에서도 Fluid Compute가 켜져 있으면 동작합니다.
- 첫 장면 사진은 서버를 거쳐 AI 회사로 전달됩니다(최대 5MB). 사람 얼굴 사진은 AI 회사 정책상 거부될 수 있습니다.
- 각 AI 회사의 이용약관(상업적 이용, 생성물 표시 의무 등)을 확인하세요.

### 네이버 블로그는 왜 자동 게시가 아닌가요?
네이버 블로그 글쓰기 API는 2020년에 종료되어 공식적인 자동 게시 방법이 없습니다. 로그인 자동화(매크로) 방식은 네이버 약관 위반·계정 제재 위험이 있어 넣지 않았습니다.
대신 앱이 **글·사진·태그를 모두 만들고**, 결과 화면에서 ① 사진 저장 → ② 글쓰기 열기 → ③ 제목 복사 → ④ 본문 복사(소제목 굵게, `[사진 넣는 곳]` 표시) → ⑤ 사진 넣기 → ⑥ 태그 복사·발행 순서로 안내합니다.
휴대폰에서는 ‘사진 저장’이 공유창으로 열려 바로 앨범에 저장됩니다(컴퓨터는 zip).

## 주요 기능
| 기능 | 내용 |
|---|---|
| **음성인식(주력)** | 크롬·엣지·삼성인터넷·사파리 내장 음성인식(무료, 실시간 자막). 지원 안 되는 브라우저는 녹음 → 서버 변환(OpenAI) |
| **음성 명령** | “영상 만들어 줘”, “올려 줘”, “지워 줘”, “방금 거 지워 줘”, “읽어 줘”, “그만” |
| **음성 안내** | 앱이 진행 상황을 소리로 알려 드림(말하는 동안 음성인식 자동 일시정지) |
| **AI 대본** | Claude가 제목·장면 자막·해설·유튜브 제목/설명/태그·인스타 글 작성 |
| **영상 제작** | 1080×1920 MP4, 사진 넣기, 색 테마 4종, 채널 이름, 배경음악, (선택) AI 목소리 해설 |
| **자동 업로드** | 유튜브(구글 로그인) · 인스타그램 릴스(인스타 로그인). “끝까지 자동” 켜면 대본 후 10초 뒤 자동 완성·업로드 |
| **광고 자리** | 음성인식 화면 2곳(마이크 아래·받아쓰기 아래), 대기 화면, 완료 화면 — 애드센스/자체 배너/자리 표시 |
| **시니어 배려** | 큰 글씨 3단계, 큰 버튼, 단계 3개, 다크모드, 기기에만 저장 |

## 폴더 구조
```
app/page.js                 메인 화면 (말하기 → 확인 → 올리기)
app/api/write               AI 글쓰기 — type: video / cards / blog (Anthropic, 3개 병렬)
app/api/image               AI 그림 (OpenAI, 선택)
app/api/tts · transcribe    AI 목소리 해설 / 음성인식 보조 (OpenAI, 선택)
app/api/instagram/*         인스타그램 로그인·게시
app/api/blob                인스타그램용 영상 임시 저장 (Vercel Blob)
app/ads.txt                 애드센스 ads.txt 자동 생성
app/privacy · terms         개인정보처리방침·이용약관 (구글·메타 심사에 필요)
components/AdSlot.js        광고 자리
lib/speech.js               음성인식·음성명령·음성안내
lib/video.js                영상 제작 엔진 (형식 6종·음악 3종)
lib/cards.js                카드뉴스·블로그 사진 그리기
lib/media.js                AI 그림·사진 저장(공유/zip)·블로그 복사
lib/aivideo.js              화면: AI 영상 클립 요청·대기·불러오기
lib/videoai/                서버: AI 영상 어댑터 (runway·fal·gemini·custom·_template)
app/api/video-ai/*          start(시작) · status(확인) · cleanup(임시 클립 삭제)
lib/prompts.js              AI 지시문 (말투·분량·형식을 여기서 고치세요)
components/Tabs.js          확인 화면 탭 (영상/카드뉴스/블로그)
lib/youtube.js · instagram.js  업로드
```

---

## 1. GitHub에 올리기
```bash
cd senior-voice-studio
git init && git add . && git commit -m "말하면 영상 스튜디오 첫 버전"
# GitHub에서 새 저장소(예: senior-voice-studio, Private 권장) 만든 뒤
git remote add origin https://github.com/<내아이디>/senior-voice-studio.git
git branch -M main && git push -u origin main
```

## 2. Vercel에 배포
1. https://vercel.com → **Add New → Project** → GitHub 저장소 선택 → **Deploy** (설정 기본값 그대로)
2. 배포 주소 확인 (예: `https://senior-voice-studio.vercel.app`)
3. **Settings → Environment Variables** 에 `.env.example`의 값을 넣습니다 (최소: `NEXT_PUBLIC_APP_URL`, `ANTHROPIC_API_KEY`, `SESSION_SECRET`)
4. **Storage → Create → Blob** → 이 프로젝트에 연결 (`BLOB_READ_WRITE_TOKEN` 자동 추가, 인스타그램용)
5. **Deployments → 맨 위 ⋯ → Redeploy** (환경변수는 다시 배포해야 적용됩니다)

> `NEXT_PUBLIC_`로 시작하는 값은 화면 코드에 들어가므로 바꾸면 반드시 재배포하세요.

## 3. 유튜브 자동 업로드 설정 (Google Cloud)
1. https://console.cloud.google.com → 새 프로젝트
2. **API 및 서비스 → 라이브러리 → YouTube Data API v3 → 사용**
3. **OAuth 동의 화면**: 외부 / 앱 이름·로고·지원 이메일 / 앱 도메인에 배포 주소, `/privacy`, `/terms` 입력 / 범위에 `https://www.googleapis.com/auth/youtube.upload` 추가
4. **사용자 인증 정보 → OAuth 클라이언트 ID → 웹 애플리케이션** → 승인된 JavaScript 원본: `https://<배포주소>` (로컬 테스트면 `http://localhost:3000`도)
5. 클라이언트 ID를 `NEXT_PUBLIC_GOOGLE_CLIENT_ID` 에 넣고 재배포

**⚠️ 꼭 알아두세요**
- 심사 전(테스트 단계)에는 OAuth 동의 화면의 **테스트 사용자**로 등록한 계정만 로그인됩니다(최대 100명).
- **API 감사(Audit)를 통과하기 전에는 업로드된 영상이 ‘비공개’로 잠깁니다.** 공개 업로드를 하려면
  ① 구글 OAuth 앱 인증(Verification) ② [YouTube API Services 감사 신청서](https://support.google.com/youtube/contact/yt_api_form) 제출이 필요합니다.
  그 전까지 앱은 결과 화면에 “아직 나만 보기로 올라갔어요”라고 안내합니다.
- 기본 할당량: 하루 업로드 약 100건(프로젝트 전체). 사용자가 많아지면 감사 신청서로 증량을 요청하세요.

## 4. 인스타그램 자동 업로드 설정 (Meta)
1. https://developers.facebook.com → **앱 만들기** → 유형 **비즈니스**
2. 제품 추가: **Instagram → “Instagram API with Instagram Login”(Instagram 로그인을 통한 API 설정)**
3. **비즈니스 로그인 설정**: 리디렉션 URL에 `https://<배포주소>/api/instagram/callback`
4. Instagram 앱 ID / 앱 시크릿을 `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` 에 입력
5. 권한: `instagram_business_basic`, `instagram_business_content_publish`
6. 개발 모드에서는 **앱 역할 → 인스타그램 테스터**로 추가한 계정만 연결됩니다. 일반 사용자에게 열려면 **앱 검수(App Review)** 로 위 두 권한의 고급 액세스를 받으세요(시연 영상·개인정보처리방침 URL 필요).

**⚠️ 꼭 알아두세요**
- 인스타그램 **프로페셔널 계정(크리에이터/비즈니스)** 만 API로 게시할 수 있습니다. 개인 계정은 인스타 앱 → 설정 → 계정 유형 전환(무료)으로 바꾸면 됩니다.
- 계정당 하루 게시 한도가 있습니다(24시간 50건).
- 카드뉴스는 사진 여러 장(캐러셀, 최대 10장) 게시물로 올라갑니다. 릴스와 카드뉴스를 둘 다 켜면 게시물 2개가 올라갑니다.
- 인스타그램은 **MP4** 영상만 받습니다. 최신 크롬·사파리·삼성인터넷은 MP4로 만들어집니다.
- 영상은 Vercel Blob에 잠시 올라갔다가 게시가 끝나면 자동 삭제됩니다.

## 5. 광고 설정
광고 자리는 이미 4곳에 들어가 있습니다.

| 위치 | 환경변수 | 권장 크기 |
|---|---|---|
| 마이크 버튼 아래 (음성인식 화면) | `NEXT_PUBLIC_AD_SLOT_VOICE_TOP` | 320×100 |
| 받아쓰기·명령 안내 아래 (음성인식 화면) | `NEXT_PUBLIC_AD_SLOT_VOICE_BOTTOM` | 320×250 |
| AI 작업·영상 제작 대기 중 | `NEXT_PUBLIC_AD_SLOT_WAITING` | 336×280 |
| 완료 화면 | `NEXT_PUBLIC_AD_SLOT_DONE` | 320×250 |

- **구글 애드센스**: 사이트 추가 → `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-…` 입력 → 재배포(`/ads.txt` 자동 생성) → 승인 후 광고 단위를 만들어 슬롯 ID 입력
- **자체 광고(협찬)**: `NEXT_PUBLIC_HOUSE_AD_IMAGE`(이미지 주소), `NEXT_PUBLIC_HOUSE_AD_LINK`, `NEXT_PUBLIC_HOUSE_AD_TEXT`
- 광고가 없을 땐 “광고 자리” 상자가 보입니다. 숨기려면 `NEXT_PUBLIC_SHOW_AD_PLACEHOLDER=false`
- 애드센스 정책상 광고를 버튼 바로 옆에 두거나 클릭을 유도하면 안 됩니다. 어르신 오클릭 방지를 위해 마이크 버튼과 34px 이상 띄우고 “광고” 표시를 붙여 두었습니다.

## 6. 선택: AI 그림 · 목소리 해설 · 음성인식 보조
`OPENAI_API_KEY` 를 넣으면
- 이야기 장면마다 **AI 그림**(최대 6장)을 그려 영상·카드뉴스·블로그 사진에 씁니다. 내 사진을 고르면 내 사진이 먼저 쓰입니다. (`OPENAI_IMAGE_QUALITY=low`로 비용 절감, `OPENAI_IMAGE_OFF=true`로 끄기)
  ※ OpenAI 이미지 모델은 조직 인증(Verify Organization)이 필요할 수 있습니다.
- 영상에 장면별 **AI 목소리 해설**이 들어갑니다(배경음악은 자동으로 작아짐)
- 내장 음성인식이 없는 브라우저(파이어폭스, 일부 앱 내 브라우저)에서도 **녹음 → 글자 변환**이 됩니다

## 로컬에서 실행
```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:3000
```
※ 음성인식·마이크는 `https` 또는 `localhost`에서만 동작합니다.

## 비용 감
- Vercel Hobby(무료)로 시작 가능. 영상은 사용자 브라우저에서 만들어져 서버 비용이 거의 없습니다.
- AI 글: 이야기 1편당 Claude 호출 최대 3회(영상·카드뉴스·블로그)
- 선택 AI 그림: 이야기 1편당 최대 6장
- 선택 TTS: 영상 1편당 장면 수만큼 짧은 음성 생성

## 알려진 제약
- 영상 제작 중(30~60초)에는 화면을 켜 두고 다른 앱으로 넘어가지 마세요(브라우저가 멈추면 녹화도 멈춤).
- 카카오톡·인스타 앱 안의 브라우저는 음성인식·팝업이 막힐 수 있습니다 → “다른 브라우저로 열기”를 안내하세요.
- 유튜브 연결 토큰은 1시간 유지됩니다. 자동 모드에서 만료되면 결과 화면의 “유튜브에 올리기” 버튼을 한 번 누르면 됩니다.
