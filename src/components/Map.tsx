"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;

const STYLE = `https://api.maptiler.com/maps/hybrid/style.json?key=${MAPTILER_KEY}`;

function addLayers(map: maplibregl.Map) {
  // Overlay image first (beneath geojsons)
  if (!map.getSource("geotiff-overlay")) {
    map.addSource("geotiff-overlay", {
      type: "image",
      url: "/option_b.png",
      coordinates: [
        [-73.97176970555785, 40.67594260320339],
        [-73.96843926003247, 40.67594260320339],
        [-73.96843926003247, 40.67210772039467],
        [-73.97176970555785, 40.67210772039467],
      ],
    });
    map.addLayer({
      id: "geotiff-layer",
      type: "raster",
      source: "geotiff-overlay",
      paint: { "raster-opacity": 1 },
      layout: { visibility: "none" },
    });
  }

  // Current roadbed
  if (!map.getSource("current-roadbed")) {
    map.addSource("current-roadbed", {
      type: "geojson",
      data: "/current_roadbed.geojson",
    });
    map.addLayer({
      id: "current-roadbed-fill",
      type: "fill",
      source: "current-roadbed",
      paint: {
        "fill-color": "#f0a500",
        "fill-opacity": 0.3,
      },
      layout: { visibility: "none" },
    });
    map.addLayer({
      id: "current-roadbed-outline",
      type: "line",
      source: "current-roadbed",
      paint: {
        "line-color": "#cc8800",
        "line-width": 1,
      },
      layout: { visibility: "none" },
    });
  }

  // Roads
  if (!map.getSource("roads")) {
    map.addSource("roads", {
      type: "geojson",
      data: "/new_road.geojson",
    });
    map.addLayer({
      id: "roads-fill",
      type: "fill",
      source: "roads",
      paint: {
        "fill-color": "#d94040",
        "fill-opacity": 0.6,
      },
    });
    map.addLayer({
      id: "roads-outline",
      type: "line",
      source: "roads",
      paint: {
        "line-color": "#b83333",
        "line-width": 1,
      },
    });
  }

  // New road
  if (!map.getSource("new-road")) {
    map.addSource("new-road", {
      type: "geojson",
      data: "/new_road.geojson",
    });
    map.addLayer({
      id: "new-road-fill",
      type: "fill",
      source: "new-road",
      paint: {
        "fill-color": "#d94040",
        "fill-opacity": 0.25,
      },
    });
    map.addLayer({
      id: "new-road-outline",
      type: "line",
      source: "new-road",
      paint: {
        "line-color": "#b83333",
        "line-width": 1,
      },
    });
  }

  // New ped
  if (!map.getSource("new-ped")) {
    map.addSource("new-ped", {
      type: "geojson",
      data: "/new_ped.geojson",
    });
    map.addLayer({
      id: "new-ped-fill",
      type: "fill",
      source: "new-ped",
      paint: {
        "fill-color": "#2dce2d",
        "fill-opacity": 0.7,
      },
    });
    map.addLayer({
      id: "new-ped-outline",
      type: "line",
      source: "new-ped",
      paint: {
        "line-color": "#22a522",
        "line-width": 1,
      },
    });
  }
}

export default function Map() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [dotVisible, setDotVisible] = useState(false);
  const [roadVisible, setRoadVisible] = useState(true);
  const [pedVisible, setPedVisible] = useState(true);
  const [roadbedVisible, setRoadbedVisible] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const maxBounds: maplibregl.LngLatBoundsLike = [
      [-73.9838, 40.6601],
      [-73.9564, 40.6879],
    ];

    mapRef.current = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE,
      center: [-73.97009661, 40.67386867],
      zoom: 16,
      maxBounds,
    });

    mapRef.current.addControl(
      new maplibregl.NavigationControl(),
      "top-right",
    );

    mapRef.current.on("load", () => addLayers(mapRef.current!));

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const toggleLayerVisibility = useCallback(
    (layerIds: string[], setter: (v: boolean) => void) => {
      const map = mapRef.current;
      if (!map) return;
      const current = map.getLayoutProperty(layerIds[0], "visibility");
      const next = current === "none" ? "visible" : "none";
      for (const id of layerIds) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", next);
      }
      setter(next === "visible");
    },
    [],
  );

  const toggleDotMap = useCallback(
    () => toggleLayerVisibility(["geotiff-layer"], setDotVisible),
    [toggleLayerVisibility],
  );
  const toggleRoad = useCallback(
    () =>
      toggleLayerVisibility(
        ["roads-fill", "roads-outline", "new-road-fill", "new-road-outline"],
        setRoadVisible,
      ),
    [toggleLayerVisibility],
  );
  const togglePed = useCallback(
    () =>
      toggleLayerVisibility(
        ["new-ped-fill", "new-ped-outline"],
        setPedVisible,
      ),
    [toggleLayerVisibility],
  );
  const toggleRoadbed = useCallback(
    () =>
      toggleLayerVisibility(
        ["current-roadbed-fill", "current-roadbed-outline"],
        setRoadbedVisible,
      ),
    [toggleLayerVisibility],
  );


  return (
    <div className="relative w-full h-[100svh]">
      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      <div
        className="absolute z-10 overflow-hidden shadow-lg backdrop-blur-md border-white/20
          bottom-0 left-0 right-0 rounded-t-xl border-t grid grid-cols-2 pb-[env(safe-area-inset-bottom)]
          md:bottom-6 md:left-1/2 md:-translate-x-1/2 md:right-auto md:rounded-full md:border md:flex md:pb-0"
        style={{ background: "rgba(0, 0, 0, 0.7)" }}
      >
        {[
          { label: "New Road", color: "#ff0000", active: roadVisible, toggle: toggleRoad },
          { label: "New Pedestrian", color: "#00cc00", active: pedVisible, toggle: togglePed },
          { label: "Current Roadbed", color: "#f0a500", active: roadbedVisible, toggle: toggleRoadbed },
          { label: "DOT Plan", color: "#3b82f6", active: dotVisible, toggle: toggleDotMap },
        ].map(({ label, color, active, toggle }) => (
          <button
            key={label}
            onClick={toggle}
            className="flex items-center gap-2 px-4 py-3 md:py-2.5 md:justify-center text-white text-xs font-medium cursor-pointer active:opacity-70 md:active:opacity-100 md:active:scale-95 transition-all border-r border-white/10 last:border-r-0 even:border-r-0 md:even:border-r hover:bg-white/10"
          >
            <span
              className="w-3.5 h-3.5 rounded-sm shrink-0 flex items-center justify-center"
              style={{ background: active ? color : "rgba(255,255,255,0.2)" }}
            >
              {active && (
                <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5.5L4 7.5L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
