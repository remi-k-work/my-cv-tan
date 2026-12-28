// component css styles
import "maplibre-gl/dist/maplibre-gl.css";

// services, features, and other libraries
import { useState } from "react";
import { setWorkerUrl } from "maplibre-gl";
import { Map, Marker, Popup } from "react-map-gl/maplibre";
import { useGT } from "gt-tanstack-start";

// assets
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

// constants
import { MAP_STYLE } from "./map-constants";

// MapLibre runs its tile parsing in a Web Worker; let Vite bundle the worker as a self-contained asset
setWorkerUrl(workerUrl);

// The map's own centre, named once so the marker cannot drift away from it (MapLibre takes longitude first)
const MAP_CENTER = { longitude: 21.98322537033913, latitude: 50.05142444038861 };
const MAP_ZOOM = 17;

export default function ReactMaplibre() {
  const t = useGT();
  const [popupOpen, setPopupOpen] = useState(false);

  return (
    <Map
      initialViewState={{ ...MAP_CENTER, zoom: MAP_ZOOM }}
      mapStyle={MAP_STYLE}
      attributionControl={{ compact: false }}
      style={{ width: "100%", height: "100%" }}
    >
      <Marker
        {...MAP_CENTER}
        anchor="bottom"
        onClick={(event) => {
          event.originalEvent.stopPropagation();
          setPopupOpen((open) => !open);
        }}
      />
      {popupOpen && (
        <Popup {...MAP_CENTER} anchor="bottom" offset={[0, -38.1]} onClose={() => setPopupOpen(false)}>
          {t`Let's talk about your next project`}
          <br />
          {t`over a cup of coffee 😄`}
        </Popup>
      )}
    </Map>
  );
}
