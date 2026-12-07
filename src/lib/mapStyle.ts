import SURF from '../data/surf.json'
import type { Feature, FeatureCollection } from 'geojson'
// Тёмный стиль карты в духе ночного режима Яндекс Карт, в цветах бренда.
// Векторные тайлы OpenMapTiles (© OpenStreetMap, ODbL) лежат локально в public/map: карта работает без интернета.
// Слоёв немного и у каждого свой диапазон зума — так iPad рисует только то, что видно.
import type { StyleSpecification, ExpressionSpecification } from 'maplibre-gl'

const LANDMARK = ['attraction', 'park', 'museum', 'theatre', 'castle', 'monument', 'art_gallery', 'cinema', 'stadium', 'zoo', 'place_of_worship']
const NAME: ExpressionSpecification = ['coalesce', ['get', 'name:ru'], ['get', 'name']]
const HALO = '#141317'
// Случайные подписи из OSM, которые путают на демо (например, магазин «Oleg Gruz»)
const JUNK = ['Oleg Gruz', 'Олег Груз']
const NOT_JUNK: ExpressionSpecification = ['all', ...['name', 'name:ru', 'name:latin', 'name_en', 'name:en'].map((k) => ['!', ['in', ['coalesce', ['get', k], ''], ['literal', JUNK]]])] as ExpressionSpecification
// Цвета категорий (те же, что у пинов в mapIcons)
const CAT: Record<string, string> = {
  food: '#FFCF99', bar: '#D6F09A', coffee: '#9EDFFF', active: '#A0FAC6', culture: '#DFBFFF',
  show: '#FFCAC7', banya: '#FFCAC7', walk: '#A0FAC6', workshop: '#FFCF99', karaoke: '#DFBFFF',
}
const ROAD_W = (z: number[][]): ExpressionSpecification => ['interpolate', ['exponential', 1.55], ['zoom'], ...z.flat()] as ExpressionSpecification

export function mapStyle(base: string): StyleSpecification {
  return {
    version: 8,
    glyphs: base + 'map/fonts/{fontstack}/{range}.pbf',
    light: { anchor: 'map', color: '#FFF1E6', intensity: 0.38, position: [1.3, 215, 35] },
    sources: {
      omt: { type: 'vector', tiles: [base + 'map/tiles/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14, attribution: '© OpenStreetMap, OpenMapTiles' },
      heat: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      places: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      sel: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      // Все кофейни сети Surf Coffee из OpenStreetMap: маленькие точки вблизи
      chain: { type: 'geojson', data: { type: 'FeatureCollection', features: SURF.map((c) => ({ type: 'Feature', properties: { name: 'Surf Coffee' }, geometry: { type: 'Point', coordinates: c } })) } },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#18171B' } },
      { id: 'landuse', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['residential', 'commercial', 'retail', 'industrial', 'railway']]], paint: { 'fill-color': '#1C1B20' } },
      { id: 'green', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]], paint: { 'fill-color': '#18291F' } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#1A2E22' } },
      { id: 'park2', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['park', 'cemetery', 'pitch', 'stadium', 'playground']]], paint: { 'fill-color': '#1A2E22' } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#132A44' } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#132A44', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 16, 6] } },

      // Здания: плоские на среднем зуме, объёмные вблизи
      { id: 'bld-flat', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13.5, maxzoom: 15.4, paint: { 'fill-color': '#26252B', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 14.3, 1] } },

      // Дороги: ширина растёт с зумом, крупные — светлее, магистрали — тёплые, как у Яндекса ночью
      { id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15, filter: ['==', ['get', 'class'], 'path'], paint: { 'line-color': '#2C2A31', 'line-width': 1, 'line-dasharray': [2, 1.5] } },
      { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11, filter: ['==', ['get', 'class'], 'rail'], paint: { 'line-color': '#3A3740', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 16, 2] } },
      { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 13, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#302E35', 'line-width': ROAD_W([[13, 0.5], [16, 5], [18, 12]]) } },
      { id: 'road-sec', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10.5, filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#3F3C45', 'line-width': ROAD_W([[11, 0.6], [14, 3], [16, 9], [18, 20]]) } },
      { id: 'road-pri', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['primary', 'trunk']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#55505C', 'line-width': ROAD_W([[9, 0.8], [12, 2.4], [14, 5.5], [16, 14], [18, 30]]) } },
      { id: 'road-mot', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'motorway'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#7A6A4E', 'line-width': ROAD_W([[8, 1], [12, 3], [14, 6.5], [16, 16]]) } },

      // Свечение «где сегодня хотят пойти»: видно издалека и гаснет при приближении
      {
        id: 'heat', type: 'heatmap', source: 'heat', maxzoom: 14.6,
        paint: {
          'heatmap-weight': ['get', 'w'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 10, 0.55, 13, 0.85, 15, 1.1],
          'heatmap-radius': ['interpolate', ['exponential', 1.5], ['zoom'], 10, 18, 12, 34, 13, 52, 14, 84, 15, 130],
          'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(239,49,36,0)', 0.1, 'rgba(239,49,36,.16)', 0.3, 'rgba(239,49,36,.34)', 0.55, 'rgba(239,49,36,.52)', 0.8, 'rgba(244,120,110,.62)', 1, 'rgba(255,202,199,.72)'],
          'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 12.5, 0.6, 13.6, 0.3, 14.6, 0],
        },
      },

      {
        id: 'bld-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 15,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 10], 0, '#2A292F', 25, '#312F37', 60, '#3A3841', 150, '#46434E'],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.6, ['coalesce', ['get', 'render_height'], 10]],
          // Основание всегда с земли: у частей зданий в тайлах нет нижнего объёма, и они «висят» в воздухе
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.92,
          'fill-extrusion-vertical-gradient': true,
        },
      },

      // Подписи города
      {
        id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'water_name', minzoom: 12,
        layout: { 'text-field': NAME, 'text-font': ['Noto Sans Italic'], 'text-size': 12 },
        paint: { 'text-color': '#4C6E96', 'text-halo-color': HALO, 'text-halo-width': 1.2 },
      },
      {
        id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13,
        filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'trunk', 'minor']]],
        layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 16, 13.5, 18, 15], 'text-max-angle': 30, 'symbol-spacing': 320 },
        paint: { 'text-color': '#A59FAB', 'text-halo-color': HALO, 'text-halo-width': 1.6 },
      },
      {
        id: 'housenumber', type: 'symbol', source: 'omt', 'source-layer': 'housenumber', minzoom: 16.2,
        layout: { 'text-field': ['get', 'housenumber'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-padding': 4 },
        paint: { 'text-color': '#77717D', 'text-halo-color': '#26252B', 'text-halo-width': 1 },
      },
      {
        // Достопримечательности, парки, музеи и театры: центр не выглядит пустым уже с 14-го зума
        id: 'landmark', type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: 14,
        filter: ['all', ['has', 'name'], NOT_JUNK, ['in', ['get', 'class'], ['literal', LANDMARK]], ['<=', ['get', 'rank'], ['step', ['zoom'], 6, 15, 12, 16, 30]]],
        layout: { 'icon-image': 'poi-dot', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 11, 17, 12.5], 'text-anchor': 'left', 'text-offset': [0.7, 0], 'text-max-width': 9, 'text-optional': true, 'symbol-sort-key': ['get', 'rank'], 'text-padding': 6 },
        paint: { 'text-color': '#B7AFC4', 'text-halo-color': HALO, 'text-halo-width': 1.3 },
      },
      {
        id: 'poi', type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: 16,
        filter: ['all', ['has', 'name'], NOT_JUNK, ['<=', ['get', 'rank'], 24], ['!', ['in', ['get', 'class'], ['literal', ['railway', 'entrance', 'bus', 'parking', 'gate', 'lift_gate', 'atm', 'office', ...LANDMARK]]]]],
        layout: { 'icon-image': 'poi-dot', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-anchor': 'left', 'text-offset': [0.7, 0], 'text-max-width': 8, 'text-optional': true, 'symbol-sort-key': ['get', 'rank'] },
        paint: { 'text-color': '#7D7783', 'text-halo-color': HALO, 'text-halo-width': 1.2 },
      },
      {
        id: 'suburb', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 10.5, maxzoom: 14.6,
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
        layout: { 'text-field': ['upcase', NAME], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 14, 11.5], 'text-letter-spacing': 0.1, 'text-max-width': 8 },
        paint: { 'text-color': '#67616D', 'text-halo-color': HALO, 'text-halo-width': 1.4 },
      },
      {
        id: 'train', type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: 12.5,
        filter: ['all', ['==', ['get', 'class'], 'railway'], ['==', ['get', 'subclass'], 'station']],
        layout: { 'icon-image': 'train', 'text-field': ['step', ['zoom'], '', 14.5, NAME], 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-anchor': 'top', 'text-offset': [0, 1], 'text-optional': true, 'text-max-width': 9 },
        paint: { 'text-color': '#B3ADB8', 'text-halo-color': HALO, 'text-halo-width': 1.4 },
      },
      {
        id: 'metro', type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: 11.5,
        filter: ['all', ['==', ['get', 'class'], 'railway'], ['==', ['get', 'subclass'], 'subway']],
        layout: {
          'icon-image': 'metro', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11.5, 0.75, 14, 1],
          'text-field': ['step', ['zoom'], '', 13, NAME], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11.5, 16, 13],
          'text-anchor': 'top', 'text-offset': [0, 0.9], 'text-optional': true, 'text-max-width': 8, 'icon-padding': 1,
        },
        paint: { 'text-color': '#E9E6EC', 'text-halo-color': HALO, 'text-halo-width': 1.6 },
      },

      // Наши места, как у Яндекса: каждое место всегда видно точкой на своём месте,
      // а крупный пин с подписью появляется там, где ему хватает места. Без кластеров точки не перескакивают при зуме.
      {
        id: 'chain-dots', type: 'circle', source: 'chain', minzoom: 13.6,
        paint: {
          'circle-color': '#9EDFFF', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.6, 1.6, 16, 3.5],
          'circle-stroke-color': '#121213', 'circle-stroke-width': 1, 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 13.6, 0, 14.2, 0.9],
          'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 13.6, 0, 14.2, 1],
        },
      },
      {
        id: 'chain-label', type: 'symbol', source: 'chain', minzoom: 15.6,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 10.5, 'text-anchor': 'left', 'text-offset': [0.6, 0], 'text-optional': true },
        paint: { 'text-color': '#9EDFFF', 'text-halo-color': '#121213', 'text-halo-width': 1.4 },
      },
      {
        id: 'dots', type: 'circle', source: 'places',
        paint: {
          'circle-color': ['match', ['get', 'cat'], ...Object.entries(CAT).flat(), '#DFBFFF'] as unknown as ExpressionSpecification,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 3, 13, 4.5, 16, 5.5],
          'circle-stroke-color': '#121213', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2],
          'circle-pitch-alignment': 'viewport',
        },
      },
      {
        // Фото-пины: партнёры и крупные события видны издалека, остальные с 12-го зума. Подпись под пином с 13-го
        id: 'pins', type: 'symbol', source: 'places', minzoom: 10, maxzoom: 14.8,
        layout: {
          'icon-image': ['step', ['zoom'], ['case', ['get', 'big'], ['get', 'img'], ''], 12, ['get', 'img']],
          'icon-anchor': 'bottom',
          'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 0.72, 13, 0.9, 14.5, 1],
          'icon-padding': 2,
          'symbol-sort-key': ['get', 'rank'],
          'text-field': ['step', ['zoom'], '', 13, ['get', 'name']],
          'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.25], 'text-max-width': 9, 'text-optional': true,
        },
        paint: { 'text-color': '#F2F3F5', 'text-halo-color': '#121213', 'text-halo-width': 1.8 },
      },
      {
        // Вблизи — белые плашки с фото, временем и «% тебе», как на слайде 12. Не влезает — остаётся точка
        id: 'bubbles', type: 'symbol', source: 'places', minzoom: 14.8,
        layout: {
          'icon-image': ['get', 'bb'], 'icon-anchor': 'bottom-left', 'icon-offset': [-22, 0],
          'icon-padding': 2, 'symbol-sort-key': ['get', 'rank'],
        },
      },
      {
        id: 'sel', type: 'symbol', source: 'sel',
        layout: {
          'icon-image': ['get', 'img'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true,
          'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 15, 'text-anchor': 'top', 'text-offset': [0, 0.4],
          'text-allow-overlap': true, 'text-max-width': 12,
        },
        paint: { 'text-color': '#FFFFFF', 'text-halo-color': '#121213', 'text-halo-width': 2 },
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
  for (const p of places) for (let i = 0; i < 3; i++) f.push({ type: 'Feature', properties: { w: 0.5 + rnd() * 0.4 }, geometry: { type: 'Point', coordinates: [p.ll[0] + gauss() * 0.0012, p.ll[1] + gauss() * 0.0008] } })
  return { type: 'FeatureCollection', features: f } as FeatureCollection
}
