/**
 * Removes fields that must never reach a browser (the paid download location).
 * Use on every product object that is sent to a client or a client component.
 */
export function toPublicProduct<T extends { zipUrl?: unknown }>(product: T): Omit<T, 'zipUrl'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { zipUrl, ...rest } = product;
  return rest;
}
