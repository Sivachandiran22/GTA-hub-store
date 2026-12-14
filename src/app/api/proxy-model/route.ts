import prisma from '@/lib/db';

// Streams a product's 3D model past CORS limits. To stop this being an open
// proxy (fetching anything, including internal addresses, on our server's
// behalf), it only fetches URLs that an admin saved as a product's model3dUrl.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get('url');

    if (!targetUrl || !/^https?:\/\//.test(targetUrl)) {
      return new Response('Missing or invalid url parameter', { status: 400 });
    }

    const known = await prisma.product.findFirst({
      where: { model3dUrl: targetUrl },
      select: { id: true },
    });
    if (!known) {
      return new Response('Model not found', { status: 404 });
    }

    const response = await fetch(targetUrl);

    if (!response.ok) {
      return new Response(`Failed to fetch model: ${response.statusText}`, { status: response.status });
    }

    const contentType = response.headers.get('content-type') || 'model/gltf-binary';

    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error) {
    console.error('Model proxy error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
