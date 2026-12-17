export const ASSET_TYPES = [
  'Vehicle',
  'Ped / Character',
  'Map / MLO / Building',
  'Prop',
  'Script / Feature',
  'Clothing / Texture',
  '3D Model (any engine)',
  'Other',
] as const;

export const CUSTOM_ORDER_STATUSES = [
  { id: 'NEW', label: 'Request received' },
  { id: 'QUOTED', label: 'Quote ready' },
  { id: 'ACCEPTED', label: 'Quote accepted' },
  { id: 'IN_PROGRESS', label: 'In progress' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'DECLINED', label: 'Declined' },
  { id: 'CANCELLED', label: 'Cancelled' },
] as const;

export const STATUS_IDS: string[] = CUSTOM_ORDER_STATUSES.map((s) => s.id);

export function statusLabel(id: string): string {
  return CUSTOM_ORDER_STATUSES.find((s) => s.id === id)?.label ?? id;
}

/** Tailwind classes for a status pill. */
export function statusClasses(id: string): string {
  switch (id) {
    case 'QUOTED':
      return 'bg-brand-orange/15 text-brand-orange border-brand-orange/30';
    case 'ACCEPTED':
    case 'IN_PROGRESS':
      return 'bg-brand-green/15 text-brand-green border-brand-green/30';
    case 'DELIVERED':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'DECLINED':
    case 'CANCELLED':
      return 'bg-red-500/10 text-red-400 border-red-500/30';
    default:
      return 'bg-white/5 text-gray-300 border-white/10';
  }
}
