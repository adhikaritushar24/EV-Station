import React, { useState } from "react";
import { formatDistance, getAvailabilityStatus } from "../utils/distance";
import "./Sidebar.css";

export default function Sidebar({
  stations,
  userLocation,
  onLocate,
  onSelectStation,
  onShowRoute,
  loading,
  onSimulateLocation,
  activeStation,
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = stations.filter((s) => {
    const match =
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.address.toLowerCase().includes(query.toLowerCase());
    if (!match) return false;
    if (filter === "available") return s.available > 0;
    if (filter === "fast") return s.power.includes("DC");
    return true;
  });

  return (
    <aside className="sidebar">
      {/* Top Buttons */}
      <div className="sidebar-top">
        <p className="sidebar-title">Find Stations</p>
        <button
          className={`locate-btn ${loading ? "loading" : ""}`}
          onClick={onLocate}
          disabled={loading}
        >
          {loading ? <span className="spinner" /> : "📍"}
          {loading ? "Locating…" : "Use My Location"}
        </button>
        <button className="simulate-btn" onClick={onSimulateLocation}>
          🎯 Simulate Location
        </button>
      </div>

      {/* Search */}
      <div className="search-wrap">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search stations or area…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button className="clear-btn" onClick={() => setQuery("")}>
              ×
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="filter-row">
        {[
          ["all", "All"],
          ["available", "✅ Available"],
          ["fast", "⚡ Fast DC"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`filter-btn ${filter === key ? "active" : ""}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Stats */}
      {userLocation && (
        <div className="stats-row">
          <div className="stat-item">
            <span className="stat-num">{filtered.length}</span>
            <span className="stat-label">Total</span>
          </div>
          <div className="stat-item">
            <span className="stat-num">
              {filtered.filter((s) => s.available > 0).length}
            </span>
            <span className="stat-label">Free</span>
          </div>
          <div className="stat-item">
            <span className="stat-num">
              {filtered.length > 0
                ? `${filtered[0].distance?.toFixed(1) ?? "—"}`
                : "—"}
            </span>
            <span className="stat-label">km away</span>
          </div>
        </div>
      )}

      {/* List */}
      <div className="station-list">
        {filtered.length === 0 ? (
          <div className="list-empty">
            <span>🔌</span>
            <span>No stations found</span>
          </div>
        ) : (
          filtered.map((s, i) => (
            <StationCard
              key={s.id}
              station={s}
              rank={userLocation ? i + 1 : null}
              isNearest={userLocation && i === 0}
              isActive={activeStation?.id === s.id}
              onSelect={() => onSelectStation(s)}
              onRoute={() => onShowRoute(s)}
              showRoute={!!userLocation}
            />
          ))
        )}
      </div>
    </aside>
  );
}

function StationCard({
  station,
  rank,
  isNearest,
  isActive,
  onSelect,
  onRoute,
  showRoute,
}) {
  const status = getAvailabilityStatus(station.available, station.total);

  return (
    <div
      className={`station-card ${isNearest ? "nearest-card" : ""} ${isActive ? "active-card" : ""}`}
      onClick={onSelect}
    >
      {isNearest && <div className="nearest-tag">⚡ Nearest</div>}

      <div className="card-top" style={{ marginTop: isNearest ? 14 : 0 }}>
        {rank && <div className="rank-num">#{rank}</div>}
        <div className="card-info">
          <div className="card-name">{station.name}</div>
          <div className="card-addr">📍 {station.address}</div>
        </div>
      </div>

      <div className="card-meta">
        <div className="card-row">
          <span className="status-dot" style={{ color: status.color }}>
            ● {status.label}
          </span>
          <span className="port-info">
            {station.available}/{station.total} ports
          </span>
        </div>
        <div className="card-row">
          <span className="power-info">⚡ {station.power}</span>
          <span className="price-info">₹{station.pricePerUnit}/unit</span>
        </div>

        {station.distance !== undefined && (
          <div className="dist-box">
            <span className="dist-value">
              📏 {formatDistance(station.distance)}
            </span>
            <span className="rating-value">⭐ {station.rating}</span>
          </div>
        )}

        <div className="chips-row">
          {station.connectors.slice(0, 3).map((c) => (
            <span key={c} className="chip">
              {c}
            </span>
          ))}
          {station.open24x7 && <span className="chip open">24/7</span>}
          {showRoute && (
            <button
              className="chip"
              style={{
                background: "#EBF1FF",
                borderColor: "#93C5FD",
                color: "#2563EB",
                fontWeight: 600,
                cursor: "pointer",
              }}
              onClick={(e) => {
                e.stopPropagation();
                onRoute();
              }}
            >
              🗺 Route
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
