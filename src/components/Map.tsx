"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-compare/dist/maplibre-gl-compare.css";


const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;

const STYLES = {
  satellite: `https://api.maptiler.com/maps/satellite/style.json?key=${MAPTILER_KEY}`,
  standard: "https://tiles.stadiamaps.com/styles/alidade_bright.json",
} as const;

type BaseLayer = keyof typeof STYLES;

function addOverlay(map: maplibregl.Map) {
  if (map.getSource("geotiff-overlay")) return;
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
  });
}

export default function Map() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const beforeRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<{ remove(): void } | null>(null);
  const beforeMap = useRef<maplibregl.Map | null>(null);
  const afterMap = useRef<maplibregl.Map | null>(null);
  const [baseLayer, setBaseLayer] = useState<BaseLayer>("satellite");

  useEffect(() => {
    if (!wrapperRef.current || !beforeRef.current || !afterRef.current) return;
    if (beforeMap.current) return;

    const maxBounds: maplibregl.LngLatBoundsLike = [
      [-73.9838, 40.6601],
      [-73.9564, 40.6879],
    ];

    beforeMap.current = new maplibregl.Map({
      container: beforeRef.current,
      style: STYLES.satellite,
      center: [-73.97009661, 40.67386867],
      zoom: 16,
      maxBounds,
    });

    afterMap.current = new maplibregl.Map({
      container: afterRef.current,
      style: STYLES.satellite,
      center: [-73.97009661, 40.67386867],
      zoom: 16,
      maxBounds,
    });

    afterMap.current.addControl(
      new maplibregl.NavigationControl(),
      "top-right",
    );

    beforeMap.current.on("load", () => addOverlay(beforeMap.current!));

    import("@maplibre/maplibre-gl-compare").then(({ default: Compare }) => {
      if (!wrapperRef.current || !beforeMap.current || !afterMap.current)
        return;
      compareRef.current = new Compare(
        beforeMap.current,
        afterMap.current,
        wrapperRef.current,
      );
    });

    return () => {
      compareRef.current?.remove();
      compareRef.current = null;
      beforeMap.current?.remove();
      beforeMap.current = null;
      afterMap.current?.remove();
      afterMap.current = null;
    };
  }, []);

  const toggleBaseLayer = useCallback(() => {
    setBaseLayer((prev) => {
      const next: BaseLayer = prev === "satellite" ? "standard" : "satellite";
      const url = STYLES[next];

      for (const map of [beforeMap.current, afterMap.current]) {
        if (!map) continue;
        map.setStyle(url);
      }

      // Re-add the overlay on the before map once the new style finishes
      beforeMap.current?.once("idle", () => {
        addOverlay(beforeMap.current!);
      });

      return next;
    });
  }, []);

  return (
    <div ref={wrapperRef} className="relative w-full h-[100svh]">
      <div ref={beforeRef} style={{ position: "absolute", inset: 0 }} />
      <div ref={afterRef} style={{ position: "absolute", inset: 0 }} />
      <button
        onClick={toggleBaseLayer}
        className="absolute top-2 cursor-pointer active:scale-95 right-2 z-10 mt-24 overflow-hidden rounded-md shadow hover:shadow-lg transition-shadow"
        style={{ width: 72, height: 72 }}
      >
        <img
          src={baseLayer === "satellite" ? "/standard.jpg" : "/satellite.jpg"}
          alt={baseLayer === "satellite" ? "Standard" : "Satellite"}
          className="w-full h-full object-cover"
        />
        <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px]  py-0.5 text-center font-">
          {baseLayer === "satellite" ? "Standard" : "Satellite"}
        </span>
      </button>
    </div>
  );
}
