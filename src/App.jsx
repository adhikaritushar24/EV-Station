import React, { useState, useCallback } from "react";
import { stations as rawStations } from "./data/stations";
import { sortByDistance } from "./utils/distance";
import Map from "./components/Map";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import "./styles/global.css";
import "./App.css";

function randomDehradunPoint() {
  const base = { lat: 30.3165, lng: 78.0322 };
  return [
    base.lat + (Math.random() - 0.5) * 0.04,
    base.lng + (Math.random() - 0.5) * 0.04,
  ];
}

export default function App() {
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [routeTarget, setRouteTarget] = useState(null);

  const stations = userLocation
    ? sortByDistance(rawStations, userLocation[0], userLocation[1])
    : rawStations;

  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation not supported. Use Simulate Location.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
        setRouteTarget(null);
      },
      () => {
        setGeoError("Location access denied. Try Simulate Location.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  const handleSimulate = useCallback(() => {
    setGeoError(null);
    setUserLocation(randomDehradunPoint());
    setRouteTarget(null);
  }, []);

  const handleShowRoute = useCallback((station) => {
    setRouteTarget(station);
    setSelectedStation(station);
  }, []);

  const nearestStation =
    userLocation && stations.length > 0 ? stations[0] : null;

  return (
    <div className="app">
      <Header nearestStation={nearestStation} userLocation={userLocation} />

      <div className="app-body">
        <Sidebar
          stations={stations}
          userLocation={userLocation}
          onLocate={handleLocate}
          loading={locating}
          onSelectStation={setSelectedStation}
          onSimulateLocation={handleSimulate}
          onShowRoute={handleShowRoute}
          activeStation={selectedStation}
        />
        <Map
          stations={stations}
          userLocation={userLocation}
          selectedStation={selectedStation}
          onSelectStation={setSelectedStation}
          routeTarget={routeTarget}
          onShowRoute={handleShowRoute}
        />
      </div>

      {geoError && (
        <div className="geo-error">
          ⚠️ {geoError}
          <button onClick={() => setGeoError(null)}>×</button>
        </div>
      )}
    </div>
  );
}
