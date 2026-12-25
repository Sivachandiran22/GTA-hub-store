/** The Tamil Nadu packs people can reserve. Prices are planned prices: change them here and the page follows. */
export const TN_PACKS = [
  {
    id: 'map',
    name: 'Cuddalore map',
    usd: 19.99,
    inr: 999,
    text: 'The town at real size, with its real road layout and street names.',
  },
  {
    id: 'buses',
    name: 'Bus pack',
    usd: 9.99,
    inr: 499,
    text: '11 buses, from a mini bus to a double decker.',
  },
  {
    id: 'both',
    name: 'Map and buses',
    usd: 24.99,
    inr: 1299,
    text: 'Both packs together for less than buying each one.',
  },
] as const;

export type TnPackId = (typeof TN_PACKS)[number]['id'];
