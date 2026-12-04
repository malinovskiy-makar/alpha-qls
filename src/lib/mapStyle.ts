import type { Feature, FeatureCollection } from 'geojson'
// Стиль карты «графит + свечение». Векторные тайлы OpenFreeMap (OpenMapTiles, © OpenStreetMap, ODbL)
// лежат локально в public/map, поэтому карта работает без интернета.
import type { StyleSpecification } from 'maplibre-gl'

const NAME = ['coalesce', ['get', 'name:ru'], ['get', 'name']]

export function mapStyle(base: string): StyleSpecification {
  return {
    version: 8,
    glyphs: base + 'map/fonts/{fontstack}/{range}.pbf',
    light: { anchor: 'viewport', color: '#FFF4EA', intensity: 0.5, position: [1.25, 210, 38] },
    sources: {
      omt: { type: 'vector', tiles: [base + 'map/tiles/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14, attribution: '© OpenStreetMap, OpenMapTiles' },
      heat: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      dots: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#161415' } },
      { id: 'res', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['residential', 'suburb', 'neighbourhood', 'commercial', 'retail']]], paint: { 'fill-color': '#1B1819' } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['park', 'cemetery', 'grass', 'pitch', 'stadium']]], paint: { 'fill-color': '#142A1D' } },
      { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass', 'farmland']]], paint: { 'fill-color': '#13281C', 'fill-opacity': 0.95 } },
      { id: 'park2', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#163121', 'fill-opacity': 0.95 } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#0B1D36' } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#0B1D36', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.2, 16, 7] } },
      { id: 'bld-flat', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, maxzoom: 14.6, paint: { 'fill-color': '#242224', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1] } },
      { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'rail'], paint: { 'line-color': '#2C292D', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 16, 2.2] } },
      { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12.5, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2A2629', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 13, 0.45, 16, 4.5, 18, 11] } },
      { id: 'road-ter', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['tertiary', 'secondary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#38333A', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, 0.6, 14, 2.6, 16, 9, 18, 20] } },
      { id: 'road-pri-case', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['primary', 'trunk']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#121011', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 9, 1.4, 12, 3.8, 14, 7.5, 16, 17, 18, 34] } },
      { id: 'road-pri', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['primary', 'trunk']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#5A545C', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 9, 0.8, 12, 2.4, 14, 5.2, 16, 14, 18, 30] } },
      { id: 'road-mot', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'motorway'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#666068', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 8, 1, 12, 2.8, 14, 6, 16, 16] } },
      // Свечение «где сегодня хотят пойти» — под объёмными домами, чтобы дома стояли в свете
      {
        id: 'heat', type: 'heatmap', source: 'heat', maxzoom: 17,
        paint: {
          'heatmap-weight': ['get', 'w'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 13, 0.8, 15, 1.2],
          'heatmap-radius': ['interpolate', ['exponential', 1.5], ['zoom'], 11, 27, 12, 37, 13, 56, 14, 92, 15.5, 170],
          'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(90,15,10,0)', 0.07, 'rgba(90,15,10,.32)', 0.22, 'rgba(110,18,12,.55)', 0.42, 'rgba(185,34,24,.68)', 0.62, 'rgba(239,49,36,.8)', 0.84, 'rgba(242,62,38,.84)', 0.95, 'rgba(252,112,56,.88)', 1, 'rgba(255,138,61,.92)'],
          'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0.92, 14, 0.62, 15.5, 0.35, 16.5, 0.18],
        },
      },
      {
        id: 'bld-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 14.2,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 10], 0, '#292729', 30, '#312F32', 80, '#3B393D', 200, '#47454A'],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.2, 0, 14.8, ['coalesce', ['get', 'render_height'], 10]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.88,
          'fill-extrusion-vertical-gradient': true,
        },
      },
      { id: 'dots', type: 'circle', source: 'dots', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 6], 'circle-color': ['get', 'c'], 'circle-stroke-color': '#121213', 'circle-stroke-width': 1.5 } },
      {
        id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13.5,
        filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'trunk', 'minor']]],
        layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 17, 13], 'text-letter-spacing': 0.02 },
        paint: { 'text-color': '#8A848C', 'text-halo-color': '#161415', 'text-halo-width': 1.5 },
      },
      {
        id: 'suburb', type: 'symbol', source: 'omt', 'source-layer': 'place', maxzoom: 14.5,
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
        layout: { 'text-field': ['upcase', NAME], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 9.5, 14, 11], 'text-letter-spacing': 0.12, 'text-max-width': 8 },
        paint: { 'text-color': '#6C6670', 'text-halo-color': '#161415', 'text-halo-width': 1.5 },
      },
    ],
  } as StyleSpecification
}

/** Плотность «хочу» для свечения: вокруг каждого места и в известных районах (демо-данные) */
export function heatData(places: { ll: [number, number] }[]) {
  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  const C: [number, number, number, number][] = [
    [37.661, 55.767, 46, 0.004], [37.646, 55.762, 34, 0.0035], [37.664, 55.756, 30, 0.003], [37.648, 55.7695, 22, 0.0025],
    [37.63, 55.756, 26, 0.0045], [37.605, 55.763, 20, 0.004], [37.612, 55.741, 18, 0.0035], [37.623, 55.77, 14, 0.003], [37.683, 55.76, 10, 0.0035],
  ]
  const f: Feature[] = []
  for (const [x, y, n, s] of C) for (let i = 0; i < n; i++) f.push({ type: 'Feature', properties: { w: 0.6 + rnd() * 0.6 }, geometry: { type: 'Point', coordinates: [x + gauss() * s * 1.6, y + gauss() * s] } })
  for (const p of places) for (let i = 0; i < 4; i++) f.push({ type: 'Feature', properties: { w: 0.5 + rnd() * 0.4 }, geometry: { type: 'Point', coordinates: [p.ll[0] + gauss() * 0.0012, p.ll[1] + gauss() * 0.0008] } })
  return { type: 'FeatureCollection', features: f } as FeatureCollection
}
