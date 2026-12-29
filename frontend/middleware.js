export const config = { matcher: '/api/:path*' };

const DEFAULT_ORIGIN = 'https://kam-api-sqtf.onrender.com';

export default function middleware(request) {
  const url = new URL(request.url);
  const origin = process.env.KAM_API_ORIGIN || DEFAULT_ORIGIN;
  const target = new URL(url.pathname + url.search, origin);
  return new Response(null, { headers: { 'x-middleware-rewrite': target.toString() } });
}
