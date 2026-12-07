// component css styles
import "leaflet/dist/leaflet.css";

// services, features, and other libraries
import { Icon } from "leaflet";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useGT } from "gt-tanstack-start";

// assets
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// constants
import { TILE_URL } from "./map-constants";

// Use bundled default marker artwork instead of Leaflet's implicit root URL detection
Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// The map's own centre, named once so the marker cannot drift away from it
const MAP_CENTER: [number, number] = [50.05142444038861, 21.98322537033913];

export default function ReactLeaflet() {
  const gt = useGT();

  return (
    <MapContainer center={MAP_CENTER} zoom={17} className="z-0 size-full">
      {/* The canonical single-host URL: the a/b/c subdomain placeholders are deprecated now that the tile service speaks HTTP/2/3 */}
      <TileLayer url={TILE_URL} />
      <Marker position={MAP_CENTER}>
        <Popup>
          {gt("Let's talk about your next project")}
          <br />
          {gt("over a cup of coffee 😄")}
        </Popup>
      </Marker>
    </MapContainer>
  );
}
