# 0원으로 실제 서비스 만들기 (GitHub → Vercel)

모든 서비스는 **카드 등록 없이** 무료 플랜으로 씁니다. 카드가 없으면 요금이 청구될 수 없고, 한도를 넘으면 그 기능이 잠시 멈출 뿐입니다.

| 서비스 | 하는 일 | 무료 범위 | 필요 |
|---|---|---|---|
| GitHub | 코드 보관, 고치면 자동 배포 | 무료 | 필수 |
| Vercel | 웹사이트 주소·실행 | Hobby (비상업 개인 용도만) | 필수 |
| Supabase | 회원·게시물·사진 | DB 500MB · 파일 1GB · 전송 5GB/월 · 1주 미사용 시 잠듦 | 필수 |
| Google AI Studio | AI 글쓰기(Gemini) | Flash-Lite 하루 약 500회 | 필수 |
| Cloudflare | AI 그림 | 하루 10,000 뉴런 | 선택 |
| Kakao Developers | 카카오 로그인 | 무료 | 선택(권장) |
| Google Cloud | 구글 로그인·유튜브 업로드 | 무료 | 선택 |
| Meta for Developers | 인스타그램 업로드 | 무료 | 선택 |

## 1. GitHub
GitHub Desktop → File → Add local repository → 이 폴더 → Publish repository → **Keep this code private** 체크.
(`.env` 파일은 절대 올리지 마세요 — `.gitignore`에 막혀 있음)

## 2. Supabase
1. supabase.com → New project (Region: Seoul)
2. SQL Editor → `supabase/schema.sql` 전체 붙여넣기 → Run
3. Project Settings → API Keys: Project URL → `NEXT_PUBLIC_SUPABASE_URL`, anon/publishable → `NEXT_PUBLIC_SUPABASE_ANON_KEY`, service_role/secret → `SUPABASE_SERVICE_ROLE_KEY`(비밀)

## 3. Vercel
1. vercel.com → Continue with GitHub (Hobby) → Add New → Project → Import
2. Environment Variables에 `.env.example` 값 입력 (최소: SESSION_SECRET, Supabase 3개, GEMINI_API_KEY) → Deploy
3. 받은 주소를 `NEXT_PUBLIC_APP_URL`에 넣고 Redeploy
4. Supabase → Authentication → URL Configuration: Site URL = 앱 주소, Redirect URLs += `https://앱주소/auth/callback`
5. GitHub 저장소 → Settings → Secrets and variables → Actions → Variables: `SITE_URL` = 앱 주소 (Supabase 잠듦 방지)
6. 확인: `앱주소/api/health` → `"db":"ok"`

## 4. 로그인
- 카카오: developers.kakao.com → 앱 추가 → REST API 키 / 플랫폼 Web에 앱 주소 / 카카오 로그인 ON / Redirect URI `https://xxxx.supabase.co/auth/v1/callback` / 동의항목: 닉네임·프로필 사진 / 보안 → Client Secret 생성
  → Supabase → Authentication → Providers → Kakao: Client ID = REST API 키, Secret, **Allow users without an email ON**
- 구글: Google Cloud → OAuth 동의 화면 → OAuth 클라이언트(웹): JS 원본 = 앱 주소, 리디렉션 = Supabase 콜백 → Supabase Providers → Google
- 카카오만: `NEXT_PUBLIC_LOGIN_PROVIDERS=kakao`

## 5. 무료 AI
- Gemini: aistudio.google.com → Get API key → `GEMINI_API_KEY` (결제 연결하지 않기)
- Cloudflare: dash.cloudflare.com → Workers AI의 Account ID → `CLOUDFLARE_ACCOUNT_ID`, My Profile → API Tokens → Workers AI 템플릿 → `CLOUDFLARE_API_TOKEN`
- 비워 둘 것(유료): ANTHROPIC_API_KEY, OPENAI_API_KEY, RUNWAYML_API_SECRET, FAL_KEY, BLOB_READ_WRITE_TOKEN

## 6. 유튜브·인스타그램 → README 참고
유튜브는 심사 전 ‘비공개’로 올라갑니다. 공개 영상은 우리 앱 피드에서 유튜브 플레이어로 보여 저장 공간을 쓰지 않습니다.

## 7. 휴대폰 설치·광고
- 안드로이드: 크롬 ⋮ → 홈 화면에 추가 / 아이폰: 사파리 공유 → 홈 화면에 추가
- **Vercel Hobby는 비상업적 개인 용도만 허용** → 무료로 운영하는 동안 광고 환경변수는 비워 두세요. 광고 자리는 코드에 이미 있습니다.

## 운영
- 고치기: GitHub Desktop → Commit → Push → 1~2분 뒤 자동 반영
- 관리자: `update public.profiles set is_admin = true where nickname = '내닉네임';`
- 신고: Supabase Table Editor → reports / 5번 신고된 게시물은 posts.hidden = true 로 자동 숨김
