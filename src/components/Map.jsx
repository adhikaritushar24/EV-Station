import React, { useEffect, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
  Polyline,
} from "react-leaflet";
import L from "leaflet";
import { DEHRADUN_CENTER, DEFAULT_ZOOM } from "../data/stations";
import { formatDistance, getAvailabilityStatus } from "../utils/distance";
import "./Map.css";

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const makeStationIcon = (available, isNearest, isActive) => {
  const color = available === 0 ? "#EF4444" : isNearest ? "#059669" : "#16a34a";
  const size = isNearest || isActive ? 40 : 34;
  const glow = isNearest ? "#059669" : isActive ? "#16a34a" : "transparent";
  return L.divIcon({
    className: "",
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${color};
      border-radius:50% 50% 50% 4px;
      transform:rotate(-45deg);
      border:3px solid white;
      box-shadow:0 4px 14px rgba(0,0,0,0.18),0 0 0 3px ${glow}44;
      display:flex;align-items:center;justify-content:center;
    "><span style="transform:rotate(45deg);font-size:${size > 36 ? 16 : 14}px;display:block;">⚡</span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -(size + 4)],
  });
};

const userIcon = L.divIcon({
  className: "",
  html: `<div style="
    width:20px;height:20px;background:#059669;
    border-radius:50%;border:3px solid white;
    box-shadow:0 0 0 5px rgba(5,150,105,0.2),0 3px 10px rgba(0,0,0,0.2);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function FlyTo({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 14, { duration: 1.2 });
  }, [position, map]);
  return null;
}

export default function Map({
  stations,
  userLocation,
  selectedStation,
  onSelectStation,
  routeTarget,
  onShowRoute,
}) {
  const nearestId = userLocation && stations.length > 0 ? stations[0].id : null;

  const routePoints =
    userLocation && routeTarget
      ? [userLocation, [routeTarget.lat, routeTarget.lng]]
      : null;

  return (
    <div className="map-wrapper">
      <MapContainer
        center={DEHRADUN_CENTER}
        zoom={DEFAULT_ZOOM}
        className="leaflet-map"
      >
        {/* 🌿 Light Green attractive map tiles */}
        <TileLayer
          url="https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
          maxZoom={19}
        />

        {userLocation && (
          <>
            <Marker position={userLocation} icon={userIcon}>
              <Popup>
                <div
                  style={{
                    padding: "8px 12px",
                    fontFamily: "Outfit,sans-serif",
                    fontWeight: 600,
                    fontSize: 13,
                  }}
                >
                  📍 Your Location
                </div>
              </Popup>
            </Marker>
            <Circle
              center={userLocation}
              radius={400}
              pathOptions={{
                color: "#059669",
                fillColor: "#059669",
                fillOpacity: 0.07,
                weight: 1.5,
                dashArray: "4 4",
              }}
            />
            <FlyTo position={userLocation} />
          </>
        )}

        {/* Route line */}
        {routePoints && (
          <Polyline
            positions={routePoints}
            pathOptions={{
              color: "#059669",
              weight: 4,
              opacity: 0.8,
              dashArray: "8 6",
              lineCap: "round",
            }}
          />
        )}

        {stations.map((s) => {
          const status = getAvailabilityStatus(s.available, s.total);
          const isNearest = s.id === nearestId;
          const isActive = selectedStation?.id === s.id;

          return (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={makeStationIcon(s.available, isNearest, isActive)}
              eventHandlers={{ click: () => onSelectStation(s) }}
            >
              <Popup>
                <div className="popup-box">
                  {isNearest && <div className="popup-badge">⚡ Nearest</div>}
                  <div className="popup-name">{s.name}</div>
                  <div className="popup-addr">📍 {s.address}</div>

                  <hr className="popup-divider" />

                  <div className="popup-row">
                    <span style={{ color: status.color, fontWeight: 600 }}>
                      ● {status.label}
                    </span>
                    <span style={{ color: "#9CA3AF" }}>
                      {s.available}/{s.total} ports
                    </span>
                  </div>
                  <div className="popup-row">
                    <span>⚡ {s.power}</span>
                    <span style={{ color: "#059669", fontWeight: 600 }}>
                      ₹{s.pricePerUnit}/unit
                    </span>
                  </div>
                  <div className="popup-row">
                    <span>⭐ {s.rating}</span>
                    <span style={{ color: "#9CA3AF" }}>
                      {s.open24x7 ? "🕐 24/7" : "Limited hrs"}
                    </span>
                  </div>

                  {userLocation && s.distance !== undefined && (
                    <div className="popup-dist">
                      <span>📏 {formatDistance(s.distance)}</span>
                      <span>from you</span>
                    </div>
                  )}

                  <div className="popup-chips">
                    {s.connectors.map((c) => (
                      <span key={c} className="popup-chip">
                        {c}
                      </span>
                    ))}
                  </div>

                  {userLocation && (
                    <button
                      className="popup-route-btn"
                      onClick={() => onShowRoute(s)}
                    >
                      🗺 Get Directions
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
