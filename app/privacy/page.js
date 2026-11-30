export const metadata = { title: '개인정보처리방침 · 말하면 영상' };
const C = process.env.NEXT_PUBLIC_COMPANY_NAME || '운영자', M = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
export default function Privacy() {
  return (
    <main className="band"><div className="wrap doc">
      <h1>개인정보처리방침</h1>
      <p>{C}(이하 “운영자”)는 「말하면 영상」(이하 “서비스”)을 운영하며 이용자의 개인정보를 아래와 같이 처리합니다.</p>
      <h2>1. 받는 정보와 쓰는 곳</h2>
      <ul>
        <li><b>회원 정보</b>: 카카오·구글 로그인 시 닉네임, 프로필 사진, 계정 고유번호. 프로필 표시와 로그인 유지에 씁니다. (이메일은 받지 않습니다)</li>
        <li><b>올린 콘텐츠</b>: 영상·사진·글·댓글·좋아요·이웃 관계. 서비스 안에서 다른 이용자에게 보여 주는 데 씁니다.</li>
        <li><b>음성</b>: 말씀은 이용자 브라우저의 음성인식 기능(구글·애플 등 브라우저 제공사)으로 글자가 되며, 운영자는 음성을 저장하지 않습니다.</li>
        <li><b>AI 처리</b>: 받아 적은 이야기는 대본 작성을 위해 Google Gemini API로, 그림 설명은 Cloudflare Workers AI로 전달됩니다. 무료 등급의 Google API는 입력 내용을 Google 제품 개선에 사용할 수 있으니, 주민번호·전화번호 같은 민감한 정보는 말씀하지 마세요.</li>
        <li><b>유튜브·인스타그램</b>: 연결 시 이용자가 요청한 콘텐츠만 올립니다. 유튜브 접근 토큰은 브라우저 메모리에만, 인스타그램 토큰은 암호화된 쿠키로 이용자 기기에만 보관합니다.</li>
      </ul>
      <h2>2. 처리를 맡기는 곳 (수탁·국외 이전)</h2>
      <p>Supabase(회원·게시물·파일 저장), Vercel(웹사이트 호스팅), Google(로그인·Gemini·YouTube), Cloudflare(AI 그림), Kakao(로그인), Meta(Instagram). 이들 서버는 국외에 있을 수 있습니다.</p>
      <h2>3. 보관 기간과 삭제</h2>
      <p>회원 탈퇴(내 정보 → 회원 탈퇴) 즉시 프로필·게시물·댓글·좋아요·파일을 삭제합니다. 게시물은 언제든 직접 지울 수 있습니다.</p>
      <h2>4. Google API 이용</h2>
      <p>서비스의 Google 사용자 데이터 사용은 Google API 서비스 사용자 데이터 정책(제한적 사용 요건 포함)을 따르며, YouTube API 서비스를 사용합니다(YouTube 서비스 약관·Google 개인정보처리방침 적용). 권한은 https://myaccount.google.com/permissions 에서 철회할 수 있습니다.</p>
      <h2>5. 문의</h2><p>{C} {M && `· ${M}`}</p>
    </div></main>
  );
}
