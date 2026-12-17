import prisma from '@/lib/db';
import { servePicture } from '@/lib/media';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await prisma.productGallery.findUnique({ where: { id }, select: { imageUrl: true } }).catch(() => null);
  return servePicture(item?.imageUrl, new URL(request.url).searchParams.has('v'));
}
