/** In-memory cache of the public destinations list (route files may only export HTTP handlers, so it lives here). */
export const LIST_TTL = 20_000;
const box = globalThis as unknown as { _dl?: Map<string, { at: number; body: any; pending?: Promise<any> }> };
export const listCache = (box._dl ??= new Map());
export const clearDestinationsCache = () => listCache.clear();
