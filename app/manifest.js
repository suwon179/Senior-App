// 휴대폰 "홈 화면에 추가" → 앱처럼 아이콘으로 실행
export default function manifest() {
  return {
    name: '말하면 영상', short_name: '말하면 영상',
    description: '말로 이야기하면 영상·사진·글이 만들어지는 우리 동네 이야기 앱',
    start_url: '/', display: 'standalone', background_color: '#fffaf3', theme_color: '#e4572e', lang: 'ko',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
  };
}
