import test from "node:test";
import assert from "node:assert/strict";
import { validateGeoJson } from "../src/geojson-validation.js";

test("GeoJSON structural validator computes observed extent for WGS84 positions", () => {
  const result = validateGeoJson({
    type: "FeatureCollection",
    features: [
      { type: "Feature", geometry: { type: "Point", coordinates: [121.2, 25.0] }, properties: { id: 1 } },
      { type: "Feature", geometry: { type: "LineString", coordinates: [[121, 24], [122, 26]] }, properties: {} },
    ],
  });
  assert.equal(result.status, "passed");
  assert.equal(result.featureCount, 2);
  assert.deepEqual(result.extent, { west: 121, south: 24, east: 122, north: 26 });
  assert.equal(result.geometryCounts.Point, 1);
  assert.equal(result.geometryCounts.LineString, 1);
  assert.match(result.limitations.join(" "), /Does not transform coordinates/);
});

test("validator reports projected-looking coordinates and unclosed polygon rings without transforming them", () => {
  const result = validateGeoJson({
    type: "FeatureCollection",
    features: [
      { type: "Feature", geometry: { type: "Point", coordinates: [13450000, 3650000] }, properties: null },
      { type: "Feature", geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]] }, properties: {} },
    ],
  });
  assert.equal(result.status, "failed");
  assert.ok(result.issues.some((issue) => issue.code === "coordinate_out_of_range"));
  assert.ok(result.issues.some((issue) => issue.code === "unclosed_ring"));
  assert.ok(result.issues.some((issue) => issue.code === "missing_properties"));
});

test("legacy CRS metadata and null geometries are surfaced as review warnings", () => {
  const result = validateGeoJson({
    type: "FeatureCollection",
    crs: { type: "name", properties: { name: "EPSG:3857" } },
    features: [{ type: "Feature", geometry: null, properties: {} }],
  });
  assert.equal(result.status, "needs_review");
  assert.ok(result.issues.some((issue) => issue.code === "legacy_crs_member"));
  assert.ok(result.issues.some((issue) => issue.code === "null_geometry"));
});
