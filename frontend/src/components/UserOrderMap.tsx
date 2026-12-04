import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import { useEffect } from "react";

declare module "leaflet" {
  namespace Routing {
    function control(options: any): any;
    function osrmv1(options?: any): any;
  }
}

const riderIcon = new L.DivIcon({
  html: "🛵",
  iconSize: [40, 40],
  className: "map-pin map-pin--rider",
});

const deliveryIcon = new L.DivIcon({
  html: "🏠",
  iconSize: [40, 40],
  className: "map-pin map-pin--home",
});

const Routing = ({ from, to }: { from: [number, number]; to: [number, number] }) => {
  const map = useMap();

  useEffect(() => {
    const control = L.Routing.control({
      waypoints: [L.latLng(from), L.latLng(to)],
      lineOptions: {
        styles: [{ color: "#f2602d", weight: 5 }],
      },
      addWaypoints: false,
      draggableWaypoints: false,
      show: false,
      createMarker: () => null,
      router: L.Routing.osrmv1({
        serviceUrl: "https://router.project-osrm.org/route/v1",
      }),
    }).addTo(map);

    return () => {
      map.removeControl(control);
    };
  }, [from, to, map]);

  return null;
};

interface props {
  riderLocation: [number, number];
  deliveryLocation: [number, number];
}

const UserOrderMap = ({ riderLocation, deliveryLocation }: props) => {
  return (
    <MapContainer center={riderLocation} zoom={14} className="h-80 w-full rounded-[1.5rem] sm:h-96">
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={riderLocation} icon={riderIcon}>
        <Popup>Rider</Popup>
      </Marker>
      <Marker position={deliveryLocation} icon={deliveryIcon}>
        <Popup>Delivery Location</Popup>
      </Marker>
      <Routing from={riderLocation} to={deliveryLocation} />
    </MapContainer>
  );
};

export default UserOrderMap;
