import { adsenseClient } from '@/lib/adsense';

// ads.txt tells ad buyers that Google is allowed to sell ad space on this site.
// It only exists once NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-...) is set in Vercel.
export function GET() {
  const client = adsenseClient();
  if (!client) {
    return new Response('Not found', { status: 404 });
  }
  const publisherId = client.replace(/^ca-/, '');
  return new Response(`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
