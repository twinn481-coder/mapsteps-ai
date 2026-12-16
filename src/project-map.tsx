import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapLayer = {
  id: string;
  name: string;
  feature_count: number;
  content_sha256?: string | null;
  latest_validation?: { id: string; standard: string; result: { status: string; issues: Array<{ severity: string; code: string; path: string; message: string }>; issuesTruncated: boolean; limitations: string[] }; created_at: string } | null;
  geojson: GeoJSON.FeatureCollection;
};

const palette = ["#c8f169", "#74c6c0", "#f2b36b", "#e27d9b", "#9bb7ff"];

export function ProjectMap({ layers }: { layers: MapLayer[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true, attributionControl: true }).setView([20, 0], 2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    groupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; groupRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = groupRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const bounds = L.latLngBounds([]);
    layers.forEach((layer, index) => {
      const color = palette[index % palette.length];
      const geo = L.geoJSON(layer.geojson as GeoJSON.GeoJsonObject, {
        style: { color, weight: 2, fillOpacity: 0.25 },
        pointToLayer: (_feature, latlng) => L.circleMarker(latlng, { radius: 6, color, fillColor: color, fillOpacity: 0.8 }),
        onEachFeature: (feature, leaflet) => {
          const props = feature.properties || {};
          const rows = Object.entries(props).slice(0, 8).map(([key, value]) => `<div><b>${escape(key)}</b>: ${escape(String(value))}</div>`).join("");
          if (rows) leaflet.bindPopup(rows);
        },
      });
      geo.addTo(group);
      const b = geo.getBounds();
      if (b.isValid()) bounds.extend(b);
    });
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
  }, [layers]);

  return <div ref={containerRef} className="project-map" />;
}

function escape(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] as string));
}
