import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const WORLD_GEOJSON_PATH = path.join(ROOT, 'public', 'data', 'world-countries.json');
const INDEX_HTML_PATH = path.join(ROOT, 'index.html');

function isValidCoord(coord) {
  return (
    Array.isArray(coord) &&
    coord.length >= 2 &&
    Number.isFinite(coord[0]) &&
    Number.isFinite(coord[1]) &&
    coord[0] >= -180.0001 &&
    coord[0] <= 180.0001 &&
    coord[1] >= -90.0001 &&
    coord[1] <= 90.0001
  );
}

test('world-countries.json boyut diyeti, 258 özellik ve poligon bütünlüğü korunur', () => {
  const stat = fs.statSync(WORLD_GEOJSON_PATH);
  assert.ok(
    stat.size < 2.6 * 1024 * 1024,
    `world-countries.json too large: ${stat.size} bytes`
  );

  const raw = fs.readFileSync(WORLD_GEOJSON_PATH, 'utf8');
  const geojson = JSON.parse(raw);

  assert.equal(geojson.type, 'FeatureCollection');
  assert.equal(geojson.features.length, 258);

  const seenCodes = new Set();

  for (const feature of geojson.features) {
    assert.ok(feature.properties, 'Feature properties missing');
    assert.ok('name' in feature.properties);
    assert.ok('ISO3166-1-Alpha-3' in feature.properties);
    assert.ok('ISO3166-1-Alpha-2' in feature.properties);

    const a2 = feature.properties['ISO3166-1-Alpha-2'];
    if (a2) seenCodes.add(a2);
    // Natural Earth encodes France as ISO2='-99', matched by name in WorldMapView.js
    if (feature.properties.name === 'France') seenCodes.add('FR');

    const geom = feature.geometry;
    assert.ok(geom && (geom.type === 'Polygon' || geom.type === 'MultiPolygon'));

    const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
    assert.ok(polygons.length >= 1, `Empty polygons in ${feature.properties.name}`);

    for (const poly of polygons) {
      assert.ok(poly.length >= 1, `Polygon missing outer ring in ${feature.properties.name}`);
      for (const ring of poly) {
        assert.ok(
          ring.length >= 4,
          `Ring has < 4 vertices (${ring.length}) in ${feature.properties.name}`
        );
        const first = ring[0];
        const last = ring[ring.length - 1];
        assert.equal(
          first[0],
          last[0],
          `Ring X not closed in ${feature.properties.name}`
        );
        assert.equal(
          first[1],
          last[1],
          `Ring Y not closed in ${feature.properties.name}`
        );
        for (const coord of ring) {
          assert.ok(
            isValidCoord(coord),
            `Invalid coord ${JSON.stringify(coord)} in ${feature.properties.name}`
          );
        }
      }
    }
  }

  for (const code of ['TR', 'PS', 'US', 'FR', 'DE', 'JP', 'CN', 'MT', 'SG', 'CY']) {
    assert.ok(seenCodes.has(code), `Missing key ISO2 country code: ${code}`);
  }
});

test('index.html turkey-provinces.json için koşulsuz preload içermez, world-countries.json preload eder', () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  assert.ok(
    html.includes('href="./data/world-countries.json"'),
    'world-countries.json preload must remain in index.html'
  );
  assert.ok(
    !html.includes('turkey-provinces.json'),
    'turkey-provinces.json should not be preloaded unconditionally in index.html'
  );
});
