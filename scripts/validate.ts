import { loadCatalog } from '../src/content/ContentLoader';
const catalog = await loadCatalog();
console.log(`Valid content: ${catalog.games.length} games, ${catalog.raids.length} raids, ${catalog.raids.reduce((n, r) => n + r.encounters.length, 0)} encounters.`);
