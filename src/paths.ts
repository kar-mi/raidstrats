import { resolve } from 'node:path';

export const root = resolve(import.meta.dir, '..');
export const contentDir = resolve(root, 'content');
export const publicDir = resolve(root, 'public');
export const distDir = resolve(root, 'dist');
