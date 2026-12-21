// 在项目目录执行 bun run scripts/map-regions.ts 长春 茨城 水戸。
import {parentCode} from '../assets/js/map/geography.js';

const queries = process.argv.slice(2);
const root = new URL('../static/map/', import.meta.url);
const names = new Map<string, string>();
const districts = [...new Bun.Glob('{cities,japan}/*.geojson').scanSync(root.pathname)].sort();
for (const path of ['world.geojson', 'provinces.geojson', 'japan.geojson', 'germany.geojson', 'australia.geojson', ...districts]) {
  const {features} = await Bun.file(new URL(path, root)).json();
  for (const {properties: {name, adcode}} of features) {
    if (!adcode) continue;
    const parent = names.get(parentCode(adcode));
    names.set(adcode, name);
    if (!queries.length || queries.some(q => name.includes(q) || adcode.startsWith(q))) {
      console.log([adcode, parent, name].filter(Boolean).join('  '));
    }
  }
}
