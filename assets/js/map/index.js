import {loadGeography, registerGlobeTexture} from './geography.js';
import {flightLayer, flightPath} from './flight.js';
import {atlasStyle} from './style.js';

const $ = selector => document.querySelector(selector);
const atlas = $('#atlas');
const base = new URL(atlas.dataset.assets, location.href).href;
const config = JSON.parse($('#footprints').textContent);
const night = () => document.documentElement.dataset.theme === 'dark';
const flights = $('#flights');
const notice = $('#notice');
const modes = atlas.querySelectorAll('[data-mode]');

atlas.addEventListener('pointerdown', e => {
  if (!e.target.closest('.credits')) $('.credits details').open = false;
});
atlas.addEventListener('keydown', e => {
  if (e.key === 'Escape') $('.credits details').open = false;
});

// 按屏幕短边适配整颗地球，考虑透视投影和中心纬度对缩放级别的影响。
function globeView(map) {
  const center = config.globe || [114, 18];
  const {clientWidth: w, clientHeight: h} = map.getContainer();
  const radius = Math.min(w * .43, h * (w < 710 ? .38 : .43));
  const ratio = radius * 2 * Math.tan(map.getVerticalFieldOfView() * Math.PI / 360) / h;
  const scale = radius * (Math.hypot(1, ratio) + ratio);
  const zoom = Math.log2(scale * 2 * Math.PI * Math.cos(center[1] * Math.PI / 180) / 512);
  return {center, zoom, pitch: 0, bearing: 0};
}

function initRotation(map) {
  const button = $('#spin');
  let frame, previous;
  function rotate(now) {
    const {lng, lat} = map.getCenter();
    const elapsed = Math.min(100, now - previous);
    previous = now;
    map.setCenter([lng - elapsed * .003, lat]);
    frame = requestAnimationFrame(rotate);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    button.setAttribute('aria-pressed', 'false');
    button.title = button.ariaLabel = '自动旋转';
  }
  button.onclick = () => {
    if (frame) return stop();
    map.stop();
    previous = performance.now();
    frame = requestAnimationFrame(rotate);
    button.setAttribute('aria-pressed', 'true');
    button.title = button.ariaLabel = '停止旋转';
  };
  for (const event of ['pointerdown', 'wheel', 'keydown']) {
    map.getCanvas().addEventListener(event, stop, {passive: true});
  }
  for (const el of atlas.querySelectorAll('.map-controls button:not(#spin), [data-mode], #fullscreen')) {
    el.addEventListener('click', stop);
  }
}

// 聚焦多岛行政区的主体，避免遥远的离岛把视角拉到海面中央。
function mainRing(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates[0];
  const area = ring => Math.abs(ring.slice(1).reduce((a, [x, y], i) =>
    a + ring[i][0] * y - x * ring[i][1], 0));
  return geometry.coordinates.map(p => p[0]).sort((a, b) => area(b) - area(a))[0];
}

async function init() {
  notice.textContent = '正在加载地图…';
  notice.hidden = false;
  async function read(path) {
    const response = await fetch(base + path + '.geojson');
    if (!response.ok) throw new Error('无法加载地图数据 ' + path);
    return (await response.json()).features;
  }
  const [lib, geography] = await Promise.all([
    import(base + 'vendor/maplibre-gl.mjs'), loadGeography(config.places || [], read, config.airports),
  ]);
  const {places} = geography;
  const routes = config.routes || [];
  const arcs = routes.map(([from, to]) => flightPath(config.airports[from], config.airports[to]));
  const marks = new Map(Array.from(atlas.querySelectorAll('.legend span'), el =>
    [el.dataset.status, getComputedStyle(el).getPropertyValue('--mark').trim()]));
  for (const place of places) {
    if (!marks.has(place.status)) throw new Error('未知的足迹类型 ' + place.status);
    if (place.feature) place.feature.properties.color = marks.get(place.status);
  }

  registerGlobeTexture(lib, base);
  const style = atlasStyle(base, geography, night());
  const map = new lib.Map({
    container: 'map', style, center: [130, 40], zoom: 3, minZoom: -.7, maxZoom: 10.8,
    attributionControl: false, canvasContextAttributes: {antialias: true},
    cooperativeGestures: true,
    locale: {
      'Map.Title': '世界地图',
      'CooperativeGesturesHandler.WindowsHelpText': '按住 Ctrl 并滚动以缩放地图',
      'CooperativeGesturesHandler.MacHelpText': '按住 ⌘ 并滚动以缩放地图',
      'CooperativeGesturesHandler.MobileHelpText': '用双指移动或缩放地图',
    },
  });
  map.on('error', ({error, sourceId}) => {
    if (sourceId === 'gibs') return; // 高分辨率瓦片不可用时保留本地卫星底图。
    console.error(error);
    notice.hidden = false;
    notice.textContent = '部分地图数据加载失败，请刷新重试。';
  });
  if (document.fullscreenEnabled) {
    const button = $('#fullscreen');
    button.hidden = false;
    button.onclick = () => document.fullscreenElement ? document.exitFullscreen() : atlas.requestFullscreen();
    atlas.addEventListener('fullscreenchange', () => {
      const full = document.fullscreenElement === atlas;
      button.title = button.ariaLabel = full ? '退出全屏' : '全屏';
      if (full) map.cooperativeGestures.disable();
      else map.cooperativeGestures.enable();
      map.resize();
      map.jumpTo(camera(selected));
    });
  }
  let satellite = false;
  const markers = [];
  let selected;
  initRotation(map);

  function camera(item) {
    const {clientWidth: w, clientHeight: h} = map.getContainer();
    if (satellite || !places.length) return globeView(map);
    if (item && !item.feature) return {center: item.center, zoom: 9, pitch: 0, bearing: 0};
    const bounds = new lib.LngLatBounds();
    if (item) {
      for (const point of mainRing(item.feature.geometry)) bounds.extend(point);
    } else {
      for (const place of places) bounds.extend(place.center);
      // 跨洲的足迹在球面上直接按容器短边取景。
      if (bounds.getEast() - bounds.getWest() > 100) return globeView(map);
    }
    const top = Math.round(h * (item ? .17 : .27));
    const side = Math.round(w * (item ? .19 : .24));
    const padding = {top, bottom: top, left: side, right: side};
    const position = map.cameraForBounds(bounds, {padding, maxZoom: item ? 10.8 : places.length === 1 ? 5 : 8});
    return {...position, pitch: 0, bearing: 0};
  }

  function focus(item) {
    selected = item;
    for (const {place, element} of markers) element.classList.toggle('selected', place === item);
    arrangeLabels();
    map.easeTo({...camera(item), duration: 800});
  }

  function renderPlaces() {
    for (const place of places) {
      const element = document.createElement('button');
      element.className = 'place standard';
      element.dataset.status = place.status;
      element.ariaLabel = '定位到' + place.name + ' · ' + place.status;
      const label = document.createElement('b');
      label.textContent = place.name;
      element.append(label);
      element.onclick = e => {
        e.stopPropagation();
        focus(place);
      };
      const marker = new lib.Marker({element, opacityWhenCovered: 0})
        .setLngLat(place.center).addTo(map);
      markers.push({place, marker, element});
    }
  }

  // 优先标注连接航路较多的机场。同一机场只保留一份标注。
  const airports = [];
  function renderAirports() {
    const codes = routes.flat();
    const connections = new Map();
    for (const code of codes) connections.set(code, (connections.get(code) || 0) + 1);
    for (const [code, count] of [...connections].sort((a, b) => b[1] - a[1])) {
      const element = document.createElement('span');
      element.className = 'airport satellite';
      const text = document.createElement('b');
      text.textContent = code;
      element.append(text);
      const point = config.airports[code];
      new lib.Marker({element, opacityWhenCovered: 0}).setLngLat(point).addTo(map);
      airports.push({element, point, count});
    }
  }

  function arrangeAirports() {
    const labels = [];
    const width = atlas.clientWidth;
    const points = airports.map(({point}) => map.project(point));
    const overview = map.getZoom() < 3.5;
    for (const [i, {element, count}] of airports.entries()) {
      if (element.classList.contains('maplibregl-marker-covered')) continue;
      const {x, y} = points[i];
      // 远景优先显示枢纽，放大后为密集机场分别寻找标签位置。
      const nearby = points.filter((p, j) => i !== j && p.dist(points[i]) < 50);
      const hasHub = points.some((p, j) => j < i && !airports[j].element.hidden && p.dist(points[i]) < 31);
      element.hidden = overview && (hasHub || (count < 3 && nearby.some(p => p.dist(points[i]) < 35)));
      if (element.hidden) continue;
      const side = nearby.reduce((sum, p) => sum + p.x - x, 0) > 0 ? -1 : 1;
      const offsets = [[side * 23, 0], [-side * 23, 0], [0, -15], [0, 15]];
      const offset = offsets.find(([dx, dy]) => {
        if (x + dx < 17 || x + dx > width - 17) return false;
        return !labels.some(p => Math.abs(p.x - x - dx) < 39 && Math.abs(p.y - y - dy) < 19);
      });
      element.hidden = !offset;
      if (!offset) continue;
      const [dx, dy] = offset;
      element.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      labels.push({x: x + dx, y: y + dy});
    }
  }

  // 远景优先保留选中地点、居住地及没有填色的机场，放大时再分开显示。
  function arrangeLabels() {
    if (satellite) return arrangeAirports();
    const used = [];
    const width = atlas.clientWidth;
    const priority = ({place}) => {
      if (place === selected) return 4;
      if (place.status === '正在居住') return 3;
      if (place.status === '居住过') return 2;
      return place.feature ? 0 : 1;
    };
    const distant = map.getZoom() < 4;
    atlas.classList.toggle('distant', distant);
    for (const {place, marker, element} of markers.toSorted((a, b) => priority(b) - priority(a))) {
      if (element.classList.contains('maplibregl-marker-covered')) continue;
      const point = map.project(marker.getLngLat());
      element.hidden = used.some(p => p.dist(point) < (distant ? 12 : 16));
      if (element.hidden) continue;
      used.push(point);
      const half = place.name.length * 7 + 11;
      const shift = Math.max(half - point.x, Math.min(0, width - half - point.x));
      element.firstChild.style.left = 'calc(50% + ' + shift + 'px)';
      element.classList.toggle('below', point.y < 87);
    }
  }

  function setColors() {
    for (const layer of atlasStyle(base, geography, night(), satellite).layers) {
      for (const [key, value] of Object.entries(layer.paint)) {
        if (key.endsWith('-color') || key.endsWith('-opacity')) map.setPaintProperty(layer.id, key, value);
      }
      if (layer.type === 'symbol') map.setFilter(layer.id, layer.filter);
    }
  }

  function switchView(mode) {
    if (atlas.dataset.view === mode) return;
    satellite = mode === 'satellite';
    atlas.dataset.view = mode;
    for (const el of modes) el.setAttribute('aria-pressed', String(el.dataset.mode === mode));
    for (const layer of style.layers) {
      const image = layer.type === 'raster';
      if (!image && !['regions', 'rivers', 'lakes', 'marked', 'outlines'].includes(layer.id)) continue;
      map.setLayoutProperty(layer.id, 'visibility', image === satellite ? 'visible' : 'none');
    }
    map.setSky({'atmosphere-blend': satellite ? .85 : 0});
    setColors();
    flights.hidden = !satellite;
    focus();
  }

  map.once('load', () => {
    map.getCanvasContainer().append(flights);
    map.addLayer(flightLayer(flights, arcs));
    notice.hidden = true;
    renderPlaces();
    renderAirports();
    arrangeLabels();
    map.on('move', arrangeLabels);
    for (const el of modes) el.onclick = () => switchView(el.dataset.mode);
    map.on('click', 'marked', e => {
      const code = e.features[0].properties.adcode;
      focus(places.find(p => p.feature?.properties.adcode === code));
    });
    map.on('mouseenter', 'marked', () => map.getCanvas().style.cursor = 'pointer');
    map.on('mouseleave', 'marked', () => map.getCanvas().style.cursor = '');
    new MutationObserver(setColors).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  });
  map.jumpTo(camera());
  $('#zoom-in').onclick = () => map.zoomIn();
  $('#zoom-out').onclick = () => map.zoomOut();
  $('#overview').onclick = () => focus();
  $('#north').onclick = () => map.easeTo({pitch: 0, bearing: 0});
  map.on('rotate', () => $('#north svg').style.transform = 'rotate(' + -map.getBearing() + 'deg)');
  map.on('zoom', () => {
    $('#zoom-in').disabled = map.getZoom() >= map.getMaxZoom();
    $('#zoom-out').disabled = map.getZoom() <= map.getMinZoom();
  });
}

// “关于”页下半部分才需要地图，接近视口再加载引擎和数据。
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  init().catch(error => {
    console.error(error);
    notice.hidden = false;
    notice.textContent = /[一-龥]/.test(error.message) ? error.message : '地图无法加载。请检查网络及浏览器的 WebGL 2 支持。';
  });
}, {rootMargin: '350px'});
observer.observe(atlas);
