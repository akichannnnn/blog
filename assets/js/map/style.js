const gibs = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';
const geo = features => ({type: 'geojson', data: {type: 'FeatureCollection', features}});
const byZoom = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];

export function atlasStyle(base, geography, dark, satellite = false) {
  const water = dark ? '#142f42' : '#badaea';
  const land = dark ? '#2c4445' : '#f2f1e6';
  const country = dark ? '#b8cdca' : '#526763';
  const line = dark ? '#678280' : '#aebbb3';
  const text = dark ? '#b1c5c0' : '#647670';
  const border = satellite ? '#c5e5f4' : line;
  const layers = [];
  function layer(id, source, type, paint, options = {}) {
    layers.push({id, source, type, paint, ...options});
  }
  layers.push({id: 'ocean', type: 'background', paint: {'background-color': water}});
  layer('land', 'world', 'fill', {'fill-color': land});
  layer('regions', 'regions', 'fill', {'fill-color': dark ? '#354e4c' : '#fbfaf0'});
  layer('rivers', 'water', 'line', {
    'line-color': dark ? '#427084' : '#a1cadc', 'line-width': byZoom(2, .3, 5, 1.2, 9, 2),
  }, {filter: ['==', ['geometry-type'], 'LineString']});
  layer('lakes', 'water', 'fill', {'fill-color': water}, {filter: ['==', ['geometry-type'], 'Polygon']});
  const raster = {'raster-fade-duration': 220, 'raster-brightness-max': .92};
  layer('marble', 'marble', 'raster', raster, {layout: {visibility: 'none'}});
  layer('gibs', 'gibs', 'raster', raster, {minzoom: 4, layout: {visibility: 'none'}});
  layer('country-lines', 'world', 'line', {
    'line-color': border, 'line-width': byZoom(1, .75, 5, 1.25), 'line-opacity': satellite ? .65 : 1,
  });
  layer('region-lines', 'regions', 'line', {
    'line-color': border, 'line-width': byZoom(2, .45, 6, 1.1),
    'line-opacity': satellite ? byZoom(1, .17, 3, .42, 6, .62) : .95,
  });
  layer('city-lines', 'cities', 'line', {
    'line-color': border, 'line-width': byZoom(3, .4, 6, 1), 'line-dasharray': [3, 2],
    'line-opacity': satellite ? .55 : .85,
  });
  layer('marked', 'marked', 'fill', {'fill-color': ['get', 'color'], 'fill-opacity': .68});
  layer('outlines', 'marked', 'line', {'line-color': ['get', 'color'], 'line-width': 1.9});

  const names = [
    ['country', 0, byZoom(1, 11, 5, 16, 8, 20)],
    ['province', 3, byZoom(3, 11, 6, 15)],
    ['prefecture', 5, byZoom(5, 11, 8, 14)],
    ['city', 5, byZoom(5, 11, 8, 14)],
  ];
  for (const [type, minzoom, size] of names) {
    const isCountry = type === 'country';
    layer(type, 'labels', 'symbol', {
      'text-color': satellite ? '#fcffff' : isCountry ? country : text,
      'text-halo-color': satellite ? '#142734' : land, 'text-halo-width': 1.5,
    }, {
      minzoom,
      filter: ['all', ['==', ['get', 'type'], type], ['<=', ['get', 'rank'], ['max', 2, ['+', ['zoom'], 1]]],
        satellite ? true : ['!', ['get', 'marked']]],
      layout: {
        'text-field': ['get', 'name'], 'text-size': size, 'text-padding': 9,
        'text-font': ['sans-serif'], 'text-letter-spacing': isCountry ? .15 : .04,
        'symbol-sort-key': ['get', 'rank'],
      },
    });
  }

  return {
    version: 8,
    projection: {type: 'globe'},
    sources: {
      world: geo(geography.world), regions: geo(geography.regions),
      cities: geo(geography.cityLines), labels: geo(geography.labels),
      water: {type: 'geojson', data: base + 'water.geojson'},
      marked: geo(geography.places.map(p => p.feature).filter(Boolean).sort((a, b) => {
        // 同一省份中，省级代码排序在市级之前。
        return a.properties.adcode.localeCompare(b.properties.adcode);
      })),
      marble: {type: 'raster', tiles: ['marble://{z}/{x}/{y}'], tileSize: 256, maxzoom: 4},
      gibs: {type: 'raster', tiles: [gibs], tileSize: 256, maxzoom: 8},
    },
    layers,
  };
}
