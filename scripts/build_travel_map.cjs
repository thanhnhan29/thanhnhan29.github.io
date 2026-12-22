// Builds assets/data/travel-map.json: the basemap style plus a small world map.
// The world overview is drawn from this file, because the public vector tiles
// weigh 600-740 KB each at low zoom. Detailed tiles load only from TILE_ZOOM up.
//
// Usage (from a folder with topojson-server, topojson-client and topojson-simplify installed):
//   NODE_PATH=$PWD/node_modules node build_travel_map.cjs countries.geojson positron.json out.json
// Inputs: Natural Earth ne_50m_admin_0_countries.geojson (public domain) and
//   https://tiles.openfreemap.org/styles/positron
const fs = require('fs');
const { topology } = require('topojson-server');
const { presimplify, simplify, filter, filterWeight } = require('topojson-simplify');
const { merge, mesh } = require('topojson-client');

const [countriesPath, stylePath, outPath] = process.argv.slice(2);
const TILE_ZOOM = 4;
const SEA = '#cbd9e8', LAND = '#fdfdfe', BORDER = '#bcc8d5', LABEL = '#5b6b7d';

const countries = JSON.parse(fs.readFileSync(countriesPath, 'utf8'));
let topo = presimplify(topology({ countries }));
topo = simplify(topo, 0.012); // square degrees
topo = filter(topo, filterWeight(topo, 0.03));
const round = value => Array.isArray(value) ? value.map(round) : Math.round(value * 100) / 100;
const geometries = topo.objects.countries.geometries;
const shape = geometry => ({ type: geometry.type, coordinates: round(geometry.coordinates) });
const feature = (geometry, properties = {}) => ({ type: 'Feature', properties, geometry });

const labels = countries.features
  .filter(({ properties: p }) => p.LABELRANK <= 3)
  .map(({ properties: p }) => feature(
    { type: 'Point', coordinates: round([p.LABEL_X, p.LABEL_Y]) },
    { name: p.NAME_EN.replace("People's Republic of China", 'China').replace('United States of America', 'United States'), rank: p.LABELRANK }
  ));

const source = features => ({ type: 'geojson', data: { type: 'FeatureCollection', features } });
const style = JSON.parse(fs.readFileSync(stylePath, 'utf8'));
delete style.sprite;
delete style.sources.ne2_shaded;
style.projection = { type: 'globe' };
style.sky = { 'atmosphere-blend': 0 };
Object.assign(style.sources, {
  world: { ...source([feature(shape(merge(topo, geometries)))]), attribution: 'Natural Earth' },
  'world-borders': source([feature(shape(mesh(topo, topo.objects.countries, (a, b) => a !== b)))]),
  'world-labels': source(labels)
});

const hidden = /^(background|water_name|waterway_line_label|boundary_disputed|boundary_3|park|highway-shield|road_shield|airport|label_other)/;
const tileLayers = style.layers.filter(layer => !hidden.test(layer.id));
for (const layer of tileLayers) {
  layer.minzoom = Math.max(layer.minzoom || 0, TILE_ZOOM);
  layer.paint = layer.paint || {};
  if (layer.id === 'water') layer.paint['fill-color'] = SEA;
  if (layer.id === 'waterway') layer.paint['line-color'] = SEA;
  if (layer.id === 'boundary_2') layer.paint['line-color'] = BORDER;
  if (/^label_/.test(layer.id)) {
    layer.paint['text-color'] = LABEL;
    layer.layout['text-field'] = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
    for (const key of Object.keys(layer.layout)) if (key.startsWith('icon-')) delete layer.layout[key];
  }
}

style.layers = [
  { id: 'background', type: 'background', paint: { 'background-color': ['step', ['zoom'], SEA, TILE_ZOOM + 1, LAND] } },
  { id: 'world-land', type: 'fill', source: 'world', maxzoom: TILE_ZOOM + 1, paint: { 'fill-color': LAND } },
  {
    id: 'world-borders', type: 'line', source: 'world-borders', maxzoom: TILE_ZOOM,
    paint: { 'line-color': BORDER, 'line-width': 0.8 }
  },
  ...tileLayers,
  {
    id: 'world-labels', type: 'symbol', source: 'world-labels', maxzoom: TILE_ZOOM,
    filter: ['any', ['<=', ['get', 'rank'], 2], ['>=', ['zoom'], 2.6]],
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Bold'],
      'text-max-width': 6.25,
      'text-size': ['interpolate', ['linear'], ['zoom'], 1, 9, 4, 14],
      'symbol-sort-key': ['get', 'rank']
    },
    paint: { 'text-color': LABEL, 'text-halo-color': '#fff', 'text-halo-width': 1, 'text-halo-blur': 1 }
  }
];
fs.writeFileSync(outPath, JSON.stringify(style));
