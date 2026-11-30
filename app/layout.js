import './globals.css';
import Script from 'next/script';

export const metadata = {
  title: '말하면 영상 스튜디오',
  description: '말로 이야기만 하면 유튜브 쇼츠·인스타그램 릴스 영상, 카드뉴스 사진, 네이버 블로그 글이 자동으로 만들어집니다. 시니어를 위한 음성 콘텐츠 제작 앱.',
  applicationName: '말하면 영상 스튜디오'
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#e4572e' };

export default function RootLayout({ children }) {
  const ads = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet" />
        {ads && <meta name="google-adsense-account" content={ads} />}
      </head>
      <body>
        {children}
        {ads && <Script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads}`} crossOrigin="anonymous" strategy="afterInteractive" />}
      </body>
    </html>
  );
}
