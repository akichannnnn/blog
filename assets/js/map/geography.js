// 国家和地区使用两位字母。日本的政令指定都市可继续细分到区。
export function parentCode(code) {
  if (typeof code !== 'string') throw new Error('请用引号包住行政区代码 ' + code);
  if (/^[A-Z]{2}$/.test(code)) return code;
  if (/^(DE-\d{8}|AU-[A-Z]{2,3})$/.test(code)) return code.slice(0, 2);
  if (/^\d{6}$/.test(code)) return code.slice(0, 2) + '0000';
  if (/^111(0[1-9]|10)$/.test(code)) return '11100';
  if (/^\d{2}(\d{3})?$/.test(code)) return code.slice(0, 2);
  throw new Error('无效的行政区代码 ' + code);
}

function districtPath(parent) {
  if (parent.length === 2) return 'japan/' + parent;
  if (parent.length === 5) return 'japan/wards-' + parent;
  return 'cities/' + parent;
}

// 省界已有独立图层。地市只绘制本省相邻两市共用的边，避免两套数据在省界处出现双线。
function interiorBorders(features) {
  const seen = new Set();
  const lines = [];
  for (const {geometry} of features) {
    const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
    for (const ring of rings) {
      let line;
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1], b = ring[i];
        if (seen.has(b + '/' + a)) {
          if (!line) lines.push(line = [a]);
          line.push(b);
        } else {
          seen.add(a + '/' + b);
          line = null;
        }
      }
    }
  }
  return {type: 'Feature', properties: {}, geometry: {type: 'MultiLineString', coordinates: lines}};
}

export async function loadGeography(records, read, airports = {}) {
  const expanded = new Set();
  const seen = new Set();
  for (const {code, airport} of records) {
    if (seen.has(airport || code)) throw new Error('重复的足迹 ' + (airport || code));
    seen.add(airport || code);
    if (airport) {
      if (code || !airports[airport]) throw new Error('无效的机场足迹 ' + airport);
      continue;
    }
    for (let child = code; ; ) {
      const parent = parentCode(child);
      if (parent === child || expanded.has(parent)) break;
      expanded.add(parent);
      child = parent;
    }
  }
  const divisions = [...expanded].filter(id => /^\d/.test(id));
  const [world, provinces, japan, australia, germany, ...districts] = await Promise.all([
    read('world'), read('provinces'), read('japan'),
    expanded.has('AU') ? read('australia') : [],
    expanded.has('DE') ? read('germany') : [],
    ...divisions.map(id => read(districtPath(id))),
  ]);
  const regions = [...provinces, ...japan, ...australia];
  const cities = [...districts.flat(), ...germany];
  const lookup = new Map([...world, ...regions, ...cities].map(f => [f.properties.adcode, f]));
  const places = records.map(({code, airport, status, name}) => {
    if (airport) return {status, center: airports[airport], name: name || airport};
    const feature = lookup.get(code);
    if (!feature) throw new Error('未知的行政区 ' + code);
    feature.properties.status = status;
    const {center} = feature.properties;
    return {feature, status, center, name: name || feature.properties.name};
  });

  // 省和城市可以同时标记，市级色块绘制在省级色块上方。
  const labels = [];
  const addLabel = (feature, type) => {
    const {center, name, status, adcode, rank} = feature.properties;
    if (!center || (type !== 'country' && expanded.has(adcode))) return;
    labels.push({
      type: 'Feature', geometry: {type: 'Point', coordinates: center},
      properties: {name, type, rank: rank || 1, marked: Boolean(status)},
    });
  };
  for (const f of world) addLabel(f, 'country');
  for (const f of [...provinces, ...australia]) addLabel(f, 'province');
  for (const f of japan) addLabel(f, 'prefecture');
  for (const f of cities) addLabel(f, 'city');
  // 用细分区域拼合的海岸线，避免与世界底图的海岸线重复。
  return {
    world: world.filter(f => f.properties.adcode !== 'JP' && !(australia.length && f.properties.adcode === 'AU')),
    regions, cityLines: [...districts.map(interiorBorders), ...germany], labels, places,
  };
}

// 把本地等距圆柱投影的 Blue Marble 纹理转换为 Web Mercator 瓦片。
// 只在首次打开卫星图时解码。高分辨率网络瓦片未到或不可用时仍能看到整个地球。
export function registerGlobeTexture(lib, base) {
  const image = new Image();
  lib.addProtocol('marble', async ({url}, {signal}) => {
    if (!image.src) image.src = base + 'blue-marble.jpg';
    await image.decode();
    signal.throwIfAborted();
    const [z, x, y] = url.slice('marble://'.length).split('/').map(Number);
    const n = 2 ** z;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const row = i => image.height * (0.5 - Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + i / size) / n))) / Math.PI);
    for (let i = 0; i < size; i++) {
      ctx.drawImage(image, x * image.width / n, row(i), image.width / n, row(i + 1) - row(i), 0, i, size, 1);
    }
    return {data: await createImageBitmap(canvas)};
  });
}
