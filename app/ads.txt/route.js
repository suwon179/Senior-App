// 애드센스 승인에 필요한 /ads.txt 를 환경변수로 자동 생성
export function GET() {
  const c = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '';
  const pub = c.replace(/^ca-/, '');
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# NEXT_PUBLIC_ADSENSE_CLIENT 를 설정하세요\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
