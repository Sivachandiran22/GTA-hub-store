/**
 * Catalog segments (stored in Product.game) and 3D engines (Product.engines).
 * Add a game or engine here and it appears in the shop tabs, filters and admin form.
 */
export interface GameSegment {
  id: string;
  label: string;
  /** Short badge shown on product cards. */
  badge: string;
  comingSoon?: boolean;
  /** Shows GTA/FiveM compatibility rows on the product page. */
  gtaCompat?: boolean;
}

export const GAMES: GameSegment[] = [
  { id: 'GTA5', label: 'GTA V', badge: 'FiveM / SP', gtaCompat: true },
  { id: 'GTA6', label: 'GTA VI', badge: 'GTA VI', comingSoon: true },
  { id: 'RDR2', label: 'Red Dead 2', badge: 'RDR2' },
  { id: 'OTHER_GAME', label: 'Other Games', badge: 'Game mod' },
  { id: '3D_MODEL', label: '3D Assets', badge: '3D asset' },
];

export const ASSET_SEGMENT = '3D_MODEL';

export const ENGINES = [
  { id: 'BLENDER', label: 'Blender' },
  { id: 'UNITY', label: 'Unity' },
  { id: 'UNREAL', label: 'Unreal Engine' },
  { id: 'FBX_OBJ', label: 'FBX / OBJ' },
  { id: 'GLB', label: 'glTF / GLB' },
] as const;

export function gameById(id: string | null | undefined): GameSegment | undefined {
  return GAMES.find((g) => g.id === id);
}

export function engineLabel(id: string): string {
  return ENGINES.find((e) => e.id === id)?.label ?? id;
}

export const ENGINE_IDS: string[] = ENGINES.map((e) => e.id);

/** Where a GTA V mod runs. Stored as "No" in the compatibility column of the side it does not run on. */
export const WORKS_ON = [
  { id: 'both', label: 'FiveM and single player' },
  { id: 'single', label: 'Single player (story mode) only' },
  { id: 'fivem', label: 'FiveM only' },
] as const;

export function worksOnOf(p: { compatibilityGta?: string | null; compatibilityFivem?: string | null }) {
  const id = p.compatibilityFivem === 'No' ? 'single' : p.compatibilityGta === 'No' ? 'fivem' : 'both';
  return WORKS_ON.find((w) => w.id === id)!;
}

/** The compatibility columns for a choice, or nothing when the value is not one of them. */
export function worksOnData(v: unknown): { compatibilityGta?: string; compatibilityFivem?: string } {
  if (!WORKS_ON.some((w) => w.id === v)) return {};
  return {
    compatibilityGta: v === 'fivem' ? 'No' : 'v1.0.2802',
    compatibilityFivem: v === 'single' ? 'No' : 'Build 2699',
  };
}
