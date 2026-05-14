// PWA — 클라이언트 전용 렌더링.
// prerender=true: 각 라우트의 정적 HTML 셸 생성 (GH Pages 직접 URL 접근용)
// trailingSlash='always': /done/ → done/index.html 로 빌드되어 GH Pages 디렉터리 핸들링과 매칭
export const ssr = false;
export const prerender = true;
export const trailingSlash = 'always';
