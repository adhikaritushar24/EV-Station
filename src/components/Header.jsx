import React from "react";
import "./Header.css";

export default function Header({ nearestStation, userLocation }) {
  return (
    <header className="header">
      <div className="logo">
        <div className="logo-icon">⚡</div>
        <div className="logo-text">
          <h1 className="logo-title">
            EV<span>Finder</span>
          </h1>
          <p className="logo-sub">Dehradun Network</p>
        </div>
      </div>

      <div className="header-center">
        {userLocation ? (
          <div className="location-badge">
            <span className="pulse-dot" />
            Location Active
          </div>
        ) : (
          <div className="location-badge inactive">📍 No Location Set</div>
        )}
      </div>

      <div className="header-right">
        {nearestStation && (
          <div className="nearest-pill">
            <span className="nearest-label">Nearest</span>
            <span className="nearest-divider">·</span>
            <span className="nearest-name">{nearestStation.name}</span>
            <span className="nearest-dist">
              {nearestStation.distance < 1
                ? `${Math.round(nearestStation.distance * 1000)}m`
                : `${nearestStation.distance.toFixed(1)}km`}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
