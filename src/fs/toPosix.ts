import { sep } from 'node:path';

export const toPosix = (path: string) => path.split(sep).join('/');
