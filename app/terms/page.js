export const metadata = { title: '이용약관 · 말하면 영상' };
const C = process.env.NEXT_PUBLIC_COMPANY_NAME || '운영자', M = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
export default function Terms() {
  return (
    <main className="band"><div className="wrap doc">
      <h1>이용약관</h1>
      <ol>
        <li>서비스는 이용자가 말한 이야기로 영상·사진·글을 만들고, 서비스 피드와 이용자가 연결한 유튜브·인스타그램에 이용자의 요청으로 게시합니다.</li>
        <li>게시물의 권리와 책임은 올린 이용자에게 있습니다. 타인의 저작물·얼굴·개인정보를 허락 없이 올리지 마세요.</li>
        <li>다음 게시물은 금지되며 예고 없이 숨기거나 지울 수 있습니다: 욕설·혐오·폭력, 음란물, 사기·불법 광고, 허위 의료·건강 정보, 타인의 개인정보.</li>
        <li>누구나 ‘신고하기’로 신고할 수 있으며, 여러 이용자의 신고를 받은 게시물은 자동으로 숨겨지고 운영자가 확인합니다.</li>
        <li>AI가 다듬은 글은 틀릴 수 있으므로 게시 전 확인해야 합니다.</li>
        <li>이용자는 YouTube 서비스 약관과 Instagram 이용약관을 따라야 합니다.</li>
        <li>서비스는 무료이며, 무료 서비스의 사용량 제한으로 일부 기능이 잠시 멈출 수 있습니다.</li>
        <li>운영자: {C} {M && `· ${M}`}</li>
      </ol>
    </div></main>
  );
}
