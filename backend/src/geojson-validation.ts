export type GeoJsonIssue = {
  severity: "error" | "warning";
  code: string;
  path: string;
  message: string;
};

export type GeoJsonValidation = {
  standard: string;
  status: "passed" | "needs_review" | "failed";
  checkedAt: string;
  featureCount: number;
  geometryCounts: Record<string, number>;
  extent: { west: number; south: number; east: number; north: number } | null;
  issues: GeoJsonIssue[];
  issuesTruncated: boolean;
  limitations: string[];
};

type JsonRecord = Record<string, unknown>;
const geometryTypes = ["Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon"] as const;
type GeometryType = typeof geometryTypes[number];

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateGeoJson(collection: unknown): GeoJsonValidation {
  const issues: GeoJsonIssue[] = [];
  const geometryCounts: Record<string, number> = Object.fromEntries(geometryTypes.map((type) => [type, 0]));
  let extent: GeoJsonValidation["extent"] = null;
  let featureCount = 0;
  let issueCount = 0;
  const issue = (severity: GeoJsonIssue["severity"], code: string, path: string, message: string) => {
    issueCount += 1;
    if (issues.length < 200) issues.push({ severity, code, path, message });
  };

  if (!isRecord(collection) || collection.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
    issue("error", "invalid_feature_collection", "$", "Expected a GeoJSON FeatureCollection with a features array.");
  } else {
    featureCount = collection.features.length;
    if (featureCount === 0) issue("error", "empty_feature_collection", "$.features", "The collection contains no features.");
    if ("crs" in collection) {
      issue("warning", "legacy_crs_member", "$.crs", "The legacy GeoJSON crs member is not interpreted; no reprojection is performed.");
    }

    const position = (value: unknown, path: string): value is number[] => {
      if (!Array.isArray(value) || (value.length !== 2 && value.length !== 3)) {
        issue("error", "invalid_position", path, "A GeoJSON position must contain two or three numeric coordinates.");
        return false;
      }
      if (!value.every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate))) {
        issue("error", "non_finite_coordinate", path, "Coordinates must be finite numbers.");
        return false;
      }
      const longitude = value[0] as number;
      const latitude = value[1] as number;
      extent = extent
        ? {
            west: Math.min(extent.west, longitude),
            south: Math.min(extent.south, latitude),
            east: Math.max(extent.east, longitude),
            north: Math.max(extent.north, latitude),
          }
        : { west: longitude, south: latitude, east: longitude, north: latitude };
      if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
        issue("error", "coordinate_out_of_range", path, "Coordinates are outside RFC 7946 longitude/latitude ranges. Check the source CRS and axis order; MAPSTEPS does not transform coordinates.");
      }
      return true;
    };

    const line = (value: unknown, path: string, minimum: number) => {
      if (!Array.isArray(value)) {
        issue("error", "invalid_line", path, "Expected an array of coordinate positions.");
        return;
      }
      if (value.length < minimum) issue("error", "too_few_positions", path, `This geometry requires at least ${minimum} positions.`);
      value.forEach((item, index) => position(item, `${path}[${index}]`));
    };

    const ring = (value: unknown, path: string) => {
      if (!Array.isArray(value)) {
        issue("error", "invalid_ring", path, "Expected a linear ring.");
        return;
      }
      line(value, path, 4);
      if (value.length >= 4) {
        const first = value[0];
        const last = value[value.length - 1];
        if (!Array.isArray(first) || !Array.isArray(last) || first.length < 2 || last.length < 2 || first[0] !== last[0] || first[1] !== last[1]) {
          issue("error", "unclosed_ring", path, "A polygon linear ring must end at the same coordinate where it starts.");
        }
      }
    };

    const polygon = (value: unknown, path: string) => {
      if (!Array.isArray(value) || value.length === 0) {
        issue("error", "invalid_polygon", path, "A polygon must contain at least one linear ring.");
        return;
      }
      value.forEach((item, index) => ring(item, `${path}[${index}]`));
    };

    collection.features.forEach((feature, index) => {
      const path = `$.features[${index}]`;
      if (!isRecord(feature) || feature.type !== "Feature") {
        issue("error", "invalid_feature", path, "Each entry must be a GeoJSON Feature.");
        return;
      }
      if (feature.properties == null) issue("warning", "missing_properties", `${path}.properties`, "Feature properties are null or absent.");
      const geometry = feature.geometry;
      if (geometry == null) {
        issue("warning", "null_geometry", `${path}.geometry`, "Feature has no geometry.");
        return;
      }
      if (!isRecord(geometry) || !geometryTypes.includes(geometry.type as GeometryType)) {
        issue("error", "unsupported_geometry", `${path}.geometry`, "Geometry type is missing or is not supported by this validator.");
        return;
      }
      const type = geometry.type as GeometryType;
      geometryCounts[type] += 1;
      const coordinates = geometry.coordinates;
      const coordinatePath = `${path}.geometry.coordinates`;
      switch (type) {
        case "Point":
          position(coordinates, coordinatePath);
          break;
        case "MultiPoint":
          if (!Array.isArray(coordinates) || coordinates.length === 0) issue("error", "invalid_multipoint", coordinatePath, "MultiPoint coordinates must be a non-empty array.");
          else coordinates.forEach((item, pointIndex) => position(item, `${coordinatePath}[${pointIndex}]`));
          break;
        case "LineString":
          line(coordinates, coordinatePath, 2);
          break;
        case "MultiLineString":
          if (!Array.isArray(coordinates) || coordinates.length === 0) issue("error", "invalid_multilinestring", coordinatePath, "MultiLineString coordinates must be a non-empty array.");
          else coordinates.forEach((item, lineIndex) => line(item, `${coordinatePath}[${lineIndex}]`, 2));
          break;
        case "Polygon":
          polygon(coordinates, coordinatePath);
          break;
        case "MultiPolygon":
          if (!Array.isArray(coordinates) || coordinates.length === 0) issue("error", "invalid_multipolygon", coordinatePath, "MultiPolygon coordinates must be a non-empty array.");
          else coordinates.forEach((item, polygonIndex) => polygon(item, `${coordinatePath}[${polygonIndex}]`));
          break;
      }
    });
  }

  const errors = issues.some((entry) => entry.severity === "error");
  const warnings = issues.some((entry) => entry.severity === "warning");
  return {
    standard: "RFC 7946 structural subset",
    status: errors ? "failed" : warnings ? "needs_review" : "passed",
    checkedAt: new Date().toISOString(),
    featureCount,
    geometryCounts,
    extent,
    issues,
    issuesTruncated:issueCount>issues.length,
    limitations: [
      "Checks GeoJSON structure, supported geometry types, coordinate shape/range, and polygon ring closure only.",
      "Does not transform coordinates, validate CRS declarations, test polygon self-intersections/topology, or certify analytical results.",
    ],
  };
}
