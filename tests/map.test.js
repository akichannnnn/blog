import {expect, test} from 'bun:test';
import {flightPath, project} from '../assets/js/map/flight.js';
import {loadGeography} from '../assets/js/map/geography.js';
import {atlasStyle} from '../assets/js/map/style.js';
import config from '../data/footprints.yaml';
import airports from '../static/map/airports.json';

const read = path => Bun.file(new URL('../static/map/' + path + '.geojson', import.meta.url)).json();
const features = async path => (await read(path)).features;

test('所有足迹代码存在且不重复', async () => {
  const points = {...airports, ...config.airports};
  const {places} = await loadGeography(config.places, features, points);
  for (const [i, {center, status, feature, name}] of places.entries()) {
    const record = config.places[i];
    expect(center).toHaveLength(2);
    expect(center.every(Number.isFinite)).toBe(true);
    expect(status).toBe(record.status);
    if (record.name) expect(name).toBe(record.name);
    if (record.airport) {
      expect(center).toEqual(points[record.airport]);
      expect(feature).toBeUndefined();
    } else {
      expect(feature.properties.adcode).toBe(record.code);
    }
  }
});

test('国家、州、市和区按各自边界填色，机场只显示坐标点', async () => {
  const codes = ['CZ', 'AU-QLD', 'DE-09564000', 'DE-06412000', '11103', '120000'];
  const records = codes.map(code => ({code, status: '旅游过'}));
  records.push({airport: 'SWA', name: '揭阳潮汕机场', status: '路过'});
  const data = await loadGeography(records, features, airports);
  expect(data.places.map(p => p.name)).toEqual(['捷克', '昆士兰州', '纽伦堡', '法兰克福', '大宮区', '天津市', '揭阳潮汕机场']);
  expect(data.places.at(-1).center).toEqual(airports.SWA);
  const {marked} = atlasStyle('', data, false).sources;
  expect(marked.data.features.map(f => f.properties.adcode).sort()).toEqual(codes.sort());
  expect(data.labels.some(f => f.properties.name === 'さいたま市')).toBe(false);
  expect(data.labels.some(f => f.properties.name === '大宮区' && f.properties.marked)).toBe(true);
  await expect(loadGeography([records[0], records[0]], features)).rejects.toThrow('重复');
  await expect(loadGeography([{airport: '???'}], features, airports)).rejects.toThrow('机场');
});

test('只有标记到市的省、县才展开市界', async () => {
  const calls = [];
  const data = await loadGeography([
    {code: '220100', status: '居住过'}, {code: '08', status: '旅游过'},
    {code: '13104', status: '路过'}, {code: '13101', status: '正在居住'},
  ], async path => {
    calls.push(path);
    return (await read(path)).features;
  });
  expect(calls.filter(p => p.includes('/')).sort()).toEqual(['cities/220000', 'japan/13']);
  for (const line of data.cityLines) expect(line.geometry.coordinates.length).toBeGreaterThan(0);
  expect(data.places.map(p => p.name)).toEqual(['长春市', '茨城県', '新宿区', '千代田区']);
});

test('航路根据机场坐标绘制，同一路段往返只计一次', () => {
  const seen = new Set();
  const points = {...airports, ...config.airports};
  for (const pair of config.routes) {
    expect(pair).toHaveLength(2);
    const key = [...pair].sort().join('-');
    expect(seen.has(key)).toBe(false);
    seen.add(key);
    const [from, to] = pair.map(code => points[code]);
    const arc = flightPath(from, to);
    for (const [p, coordinates] of [[arc[0], from], [arc.at(-1), to]]) {
      expect(Math.hypot(...p)).toBeCloseTo(1, 9);
      expect(Math.atan2(p[0], p[2]) * 180 / Math.PI).toBeCloseTo(coordinates[0], 6);
      expect(Math.asin(p[1]) * 180 / Math.PI).toBeCloseTo(coordinates[1], 6);
    }
    expect(Math.hypot(...arc[64])).toBeGreaterThan(1);
  }
});

test('跨日界线走短弧，对跖点稳定，地球背面被遮挡', () => {
  const path = flightPath([179, 0], [-179, 0]);
  expect(path[64][2]).toBeLessThan(-1);
  expect(flightPath([0, 0], [180, 0]).flat().every(Number.isFinite)).toBe(true);
  expect(project(path[64], {clippingPlane: [0, 0, 1, -.2]}, 512, 512)).toBeNull();
  expect(() => flightPath([10, 0], [10, 0])).toThrow();
});
