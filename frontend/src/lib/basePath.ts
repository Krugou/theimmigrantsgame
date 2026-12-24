/** Prefixes public asset URLs when the game is served from a sub-path (GitHub Pages). */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const withBasePath = (path: string) => `${basePath}${path}`;
