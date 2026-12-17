import prisma from '@/lib/db';
import { servePicture } from '@/lib/media';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id }, select: { thumbnailUrl: true } }).catch(() => null);
  return servePicture(product?.thumbnailUrl, new URL(request.url).searchParams.has('v'));
}
