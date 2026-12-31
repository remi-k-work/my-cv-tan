// component css styles
import "maplibre-gl/dist/maplibre-gl.css";

// services, features, and other libraries
import { useEffect, useState } from "react";
import { setWorkerUrl } from "maplibre-gl";
import { Map, Marker, NavigationControl, Popup, useMap } from "react-map-gl/maplibre";
import { useGT } from "gt-tanstack-start";

// assets
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

// constants
import { MAP_STYLE, OSM_MAX_TILE_ZOOM } from "@/features/contact-me/domain/constants";

// MapLibre runs its tile parsing in a Web Worker; let Vite bundle the worker as a self-contained asset
setWorkerUrl(workerUrl);

// The map's own centre, named once so the marker cannot drift away from it (MapLibre takes longitude first)
const MAP_CENTER = { longitude: 21.98322537033913, latitude: 50.05142444038861 };
const MAP_ZOOM = 17;
// MapLibre's world is 512px per tile while OSM's tiles are 256px, so camera zoom z fetches OSM
// tile z + 1: camera zoom 18 shows OSM's highest tile zoom (19) at 1:1. Capping here stops the map
// before raster rounding would request the nonexistent z20 tiles.
const MAP_MAX_ZOOM = OSM_MAX_TILE_ZOOM - 1;

// Locks rotation as soon as the map instance exists, rather than waiting for tiles to finish loading
function FlatMapLock() {
  const { current } = useMap();

  useEffect(() => {
    const map = current?.getMap();
    // Keep pinch zoom and keyboard pan/zoom, only strip rotation and tilt
    map?.touchZoomRotate.disableRotation();
    map?.keyboard.disableRotation();
  }, [current]);

  return null;
}

function ContactMarker() {
  const t = useGT();
  const [popupOpen, setPopupOpen] = useState(false);

  return (
    <>
      <Marker
        {...MAP_CENTER}
        anchor="bottom"
        onClick={(event) => {
          event.originalEvent.stopPropagation();
          setPopupOpen((open) => !open);
        }}
      />
      {popupOpen && (
        <Popup
          {...MAP_CENTER}
          anchor="bottom"
          offset={[0, -38.1]}
          // MapLibre's light popup would otherwise inherit the dark theme's light text and become unreadable
          className="[&_.maplibregl-popup-content]:text-neutral-900"
          onClose={() => setPopupOpen(false)}
        >
          {t`Let's talk about your next project`}
          <br />
          {t`over a cup of coffee 😄`}
        </Popup>
      )}
    </>
  );
}

export default function ReactMaplibre() {
  return (
    <Map
      initialViewState={{ ...MAP_CENTER, zoom: MAP_ZOOM }}
      maxZoom={MAP_MAX_ZOOM}
      mapStyle={MAP_STYLE}
      attributionControl={{ compact: false }}
      dragRotate={false}
      pitchWithRotate={false}
      touchPitch={false}
      style={{ width: "100%", height: "100%" }}
    >
      <NavigationControl position="top-left" showCompass={false} />
      <FlatMapLock />
      <ContactMarker />
    </Map>
  );
}
