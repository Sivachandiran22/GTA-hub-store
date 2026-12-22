import { GAMES } from '@/lib/catalog';

export interface PortfolioInput {
  title?: string;
  description?: string | null;
  imageUrl?: string;
  videoUrl?: string | null;
  game?: string;
  clientName?: string | null;
  testimonial?: string | null;
  sortOrder?: number;
  isVisible?: boolean;
}

const isHttpUrl = (v: string) => /^https?:\/\/\S+$/i.test(v);
const optText = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) || null : undefined);

/** Validates admin input for a portfolio item. `requireAll` is true when creating. */
export function cleanPortfolioInput(body: Record<string, unknown>, requireAll: boolean): { data: PortfolioInput } | { error: string } {
  const data: PortfolioInput = {};

  if (body.title !== undefined || requireAll) {
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    if (title.length < 2) return { error: 'Title is required' };
    data.title = title;
  }
  if (body.imageUrl !== undefined || requireAll) {
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!isHttpUrl(imageUrl) && !imageUrl.startsWith('/')) return { error: 'Image must be a link (https://…)' };
    data.imageUrl = imageUrl;
  }
  if (body.videoUrl !== undefined) {
    const v = optText(body.videoUrl, 500);
    if (v && !isHttpUrl(v)) return { error: 'Video must be a link (https://…)' };
    data.videoUrl = v ?? null;
  }
  if (body.game !== undefined) {
    if (typeof body.game !== 'string' || !GAMES.some((g) => g.id === body.game)) return { error: 'Unknown game' };
    data.game = body.game;
  }
  if (body.description !== undefined) data.description = optText(body.description, 2000) ?? null;
  if (body.clientName !== undefined) data.clientName = optText(body.clientName, 80) ?? null;
  if (body.testimonial !== undefined) data.testimonial = optText(body.testimonial, 1000) ?? null;
  if (body.sortOrder !== undefined) {
    const n = Number(body.sortOrder);
    data.sortOrder = Number.isFinite(n) ? Math.round(n) : 0;
  }
  if (body.isVisible !== undefined) data.isVisible = !!body.isVisible;

  return { data };
}

/** The video id in a YouTube watch, share, Shorts or embed link, or null. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/** Turns a YouTube watch/short link into an embeddable URL, or returns null. */
export function youtubeEmbed(url: string | null | undefined): string | null {
  const id = youtubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

/** Stores a clean link for a YouTube video; anything else clears it. */
export function cleanYoutubeUrl(v: unknown): string | null {
  const id = typeof v === 'string' ? youtubeId(v.trim()) : null;
  return id ? `https://youtu.be/${id}` : null;
}
