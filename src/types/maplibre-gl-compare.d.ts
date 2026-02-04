declare module "@maplibre/maplibre-gl-compare" {
  import type { Map } from "maplibre-gl";

  export default class Compare {
    constructor(before: Map, after: Map, container: string | HTMLElement, options?: {
      mousemove?: boolean;
      orientation?: "vertical" | "horizontal";
    });
    remove(): void;
    setSlider(offset: number): void;
  }
}
