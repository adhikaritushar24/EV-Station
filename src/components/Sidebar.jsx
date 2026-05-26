import React, { useState, useMemo } from "react";
import { ALGORITHMS, formatDistance } from "../utils/distance";
import "./Sidebar.css";

const ALGO_INFO = {
  bfs: {
    title: "BFS — Nearest 5 Stations",
    desc: "Breadth-First Search: user ke paas ke 5 stations queue mein level-by-level explore karta hai.",
    complexity: "O(V + E)",
    color: "#0ea5e9",
    bg: "#f0f9ff",
    border: "#bae6fd",
  },
  dfs: {
    title: "DFS — Connected Components",
    desc: "Depth-First Search: poore charging network ko explore karke connected clusters dikhata hai.",
    complexity: "O(V + E)",
    color: "#10b981",
    bg: "#f0fdf4",
    border: "#a7f3d0",
  },
  "merge-sort": {
    title: "Merge Sort — Sorted View",
    desc: "Stations ko distance, price ya rating se sort karta hai using divide & conquer.",
    complexity: "O(n log n)",
    color: "#8b5cf6",
    bg: "#faf5ff",
    border: "#ddd6fe",
  },
  dijkstra: {
    title: "Dijkstra — Shortest Path",
    desc: "Weighted graph mein har station ka shortest path distance calculate karta hai.",
    complexity: "O((V+E) log V)",
    color: "#3b7dff",
    bg: "#eff6ff",
    border: "#bfdbfe",
  },
  haversine: {
    title: "Haversine — Direct Distance",
    desc: "Great-circle formula se direct straight-line distance nikalta hai. Fastest baseline.",
    complexity: "O(n)",
    color: "#f59e0b",
    bg: "#fffbeb",
    border: "#fde68a",
  },
};

function StatusDot({ available, total }) {
  const ratio = available / total;
  const color =
    available === 0 ? "#ef4444" : ratio <= 0.3 ? "#f97316" : "#22c55e";
  const label = available === 0 ? "Full" : ratio <= 0.3 ? "Low" : "Free";
  return (
    <span style={{ color, fontWeight: 700, fontSize: 11 }}>● {label}</span>
  );
}

function StationCard({
  station,
  index,
  isNearest,
  isActive,
  userLocation,
  onClick,
  onRoute,
  algorithm,
  componentId,
}) {
  const info = station.algorithmInfo;
  const algoColor = ALGO_INFO[algorithm]?.color || "#3b7dff";

  return (
    <div
      className={`sc ${isNearest ? "sc-nearest" : ""} ${isActive ? "sc-active" : ""}`}
      onClick={() => onClick(station)}
    >
      {isNearest && <div className="sc-nearest-tag">⚡ Nearest</div>}

      {algorithm === "dfs" && componentId !== undefined && (
        <div
          className="sc-component-badge"
          style={{
            background: `hsl(${(componentId * 67) % 360}, 65%, 94%)`,
            color: `hsl(${(componentId * 67) % 360}, 55%, 35%)`,
            borderColor: `hsl(${(componentId * 67) % 360}, 50%, 80%)`,
          }}
        >
          Cluster {componentId + 1}
        </div>
      )}

      <div className="sc-top">
        <div
          className="sc-rank"
          style={{
            background: isNearest ? "#dcfce7" : "#eff6ff",
            color: isNearest ? "#16a34a" : algoColor,
          }}
        >
          {index + 1}
        </div>
        <div className="sc-info">
          <div className="sc-name">{station.name}</div>
          <div className="sc-addr">📍 {station.address}</div>
        </div>
      </div>

      <div className="sc-meta">
        <div className="sc-row">
          <StatusDot available={station.available} total={station.total} />
          <span className="sc-ports">
            {station.available}/{station.total} ports
          </span>
        </div>
        <div className="sc-row">
          <span className="sc-power">⚡ {station.power}</span>
          <span className="sc-price">₹{station.pricePerUnit}/unit</span>
        </div>
      </div>

      {userLocation && station.distance !== undefined && (
        <div
          className="sc-dist-row"
          style={{
            borderColor: `${algoColor}33`,
            background: `${algoColor}0a`,
          }}
        >
          <span style={{ color: algoColor, fontWeight: 700 }}>
            {station.distance < 1
              ? `${Math.round(station.distance * 1000)} m`
              : `${station.distance.toFixed(2)} km`}
          </span>
          <div className="sc-dist-right">
            <span className="sc-rating">⭐ {station.rating}</span>
            {info && (
              <span
                className="sc-hops"
                style={{ color: algoColor, background: `${algoColor}15` }}
              >
                {algorithm === "bfs"
                  ? `L${info.hops}`
                  : algorithm === "dfs"
                    ? `D${info.hops}`
                    : `${info.hops}h`}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="sc-chips">
        {station.connectors.slice(0, 3).map((c) => (
          <span key={c} className="sc-chip">
            {c}
          </span>
        ))}
        {station.open24x7 && <span className="sc-chip sc-chip-open">24/7</span>}
      </div>

      {userLocation && (
        <button
          className="sc-route-btn"
          onClick={(e) => {
            e.stopPropagation();
            onRoute(station);
          }}
          style={{
            background: `linear-gradient(135deg, ${algoColor}, ${algoColor}dd)`,
          }}
        >
          🛣️ Route
        </button>
      )}
    </div>
  );
}

function groupByComponents(stations) {
  const CLUSTER_RADIUS = 3;
  const assigned = {};
  let componentId = 0;

  stations.forEach((s, i) => {
    if (assigned[s.id] !== undefined) return;
    assigned[s.id] = componentId;

    stations.forEach((t, j) => {
      if (t.id === s.id || assigned[t.id] !== undefined) return;
      const d =
        Math.sqrt(Math.pow(s.lat - t.lat, 2) + Math.pow(s.lng - t.lng, 2)) *
        111;
      if (d < CLUSTER_RADIUS) assigned[t.id] = componentId;
    });
    componentId++;
  });

  return assigned;
}

export default function Sidebar({
  stations,
  userLocation,
  onLocate,
  loading,
  onSelectStation,
  onSimulateLocation,
  onShowRoute,
  activeStation,
  algorithm,
  onAlgorithmChange,
  algoOptions,
  onAlgoOptionsChange,
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showInfo, setShowInfo] = useState(false);

  const algoCfg = ALGO_INFO[algorithm] || ALGO_INFO.haversine;

  const displayStations = useMemo(() => {
    let list = [...stations];
    if (algorithm === "bfs" && userLocation) {
      list = list.filter((s) => s.withinRadius !== false).slice(0, 5);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q),
      );
    }
    if (filter === "available") list = list.filter((s) => s.available > 0);
    if (filter === "fast") list = list.filter((s) => s.power.includes("DC"));
    if (filter === "open") list = list.filter((s) => s.open24x7);
    return list;
  }, [stations, algorithm, userLocation, search, filter]);

  const componentMap = useMemo(() => {
    if (algorithm === "dfs") return groupByComponents(displayStations);
    return {};
  }, [algorithm, displayStations]);

  const totalAvailable = stations.reduce((a, s) => a + s.available, 0);
  const totalPorts = stations.reduce((a, s) => a + s.total, 0);
  const openCount = stations.filter((s) => s.open24x7).length;

  const sortKeys = [
    { key: "distance", label: "📏 Distance", icon: "📏" },
    { key: "price", label: "₹ Price", icon: "₹" },
    { key: "rating", label: "⭐ Rating", icon: "⭐" },
  ];

  return (
    <aside className="sidebar">
      <div className="sb-header">
        <div className="sb-title-row">
          <span className="sb-title">EV Stations</span>
          <span className="sb-count">{stations.length} total</span>
        </div>

        <button className="sb-locate-btn" onClick={onLocate} disabled={loading}>
          {loading ? <span className="sb-spinner" /> : "📍"}
          {loading
            ? "Locating…"
            : userLocation
              ? "Update Location"
              : "Use My Location"}
        </button>
        <button className="sb-sim-btn" onClick={onSimulateLocation}>
          🎲 Simulate Dehradun Location
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="sb-stats">
        <div className="sb-stat">
          <span className="sb-stat-num" style={{ color: "#22c55e" }}>
            {totalAvailable}
          </span>
          <span className="sb-stat-label">Available</span>
        </div>
        <div className="sb-stat">
          <span className="sb-stat-num" style={{ color: "#3b7dff" }}>
            {totalPorts}
          </span>
          <span className="sb-stat-label">Total Ports</span>
        </div>
        <div className="sb-stat">
          <span className="sb-stat-num" style={{ color: "#f59e0b" }}>
            {openCount}
          </span>
          <span className="sb-stat-label">24/7 Open</span>
        </div>
      </div>

      <div
        className="sb-algo"
        style={{ borderColor: algoCfg.border, background: algoCfg.bg }}
      >
        <div className="sb-algo-header">
          <span className="sb-algo-label" style={{ color: algoCfg.color }}>
            ⚙️ Algorithm
          </span>
          <button
            className="sb-algo-info-btn"
            onClick={() => setShowInfo(!showInfo)}
            style={{ color: algoCfg.color }}
          >
            {showInfo ? "✕" : "ℹ"}
          </button>
        </div>

        {showInfo && (
          <div
            className="sb-algo-info"
            style={{ borderColor: algoCfg.border, color: algoCfg.color }}
          >
            <strong>{algoCfg.title}</strong>
            <p style={{ marginTop: 4, fontSize: 12, color: "#6b7280" }}>
              {algoCfg.desc}
            </p>
            <code
              style={{
                marginTop: 4,
                display: "block",
                background: `${algoCfg.color}15`,
                color: algoCfg.color,
                borderRadius: 6,
                padding: "3px 8px",
                fontSize: 11,
              }}
            >
              {algoCfg.complexity}
            </code>
          </div>
        )}

        <div className="sb-algo-grid">
          {ALGORITHMS.map((a) => {
            const cfg = ALGO_INFO[a.id];
            return (
              <button
                key={a.id}
                className={`sb-algo-btn ${algorithm === a.id ? "sb-algo-btn-active" : ""}`}
                onClick={() => onAlgorithmChange(a.id)}
                style={
                  algorithm === a.id
                    ? {
                        borderColor: cfg?.color,
                        background: cfg?.color,
                        color: "white",
                      }
                    : {}
                }
              >
                <span className="sb-algo-emoji">{a.emoji}</span>
                <span className="sb-algo-name">{a.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {algorithm === "bfs" && (
          <div className="sb-subopts">
            <span className="sb-subopt-label" style={{ color: algoCfg.color }}>
              📡 Radius
            </span>
            <div className="sb-subopt-btns">
              {[
                { val: 5, label: "5 km" },
                { val: 10, label: "10 km" },
                { val: Infinity, label: "All" },
              ].map(({ val, label }) => (
                <button
                  key={label}
                  className={`sb-subopt-btn ${algoOptions.radiusKm === val ? "sb-subopt-active" : ""}`}
                  onClick={() => onAlgoOptionsChange({ radiusKm: val })}
                  style={
                    algoOptions.radiusKm === val
                      ? {
                          background: algoCfg.color,
                          color: "white",
                          borderColor: algoCfg.color,
                        }
                      : {}
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {algorithm === "merge-sort" && (
          <div className="sb-subopts">
            <span className="sb-subopt-label" style={{ color: algoCfg.color }}>
              🔀 Sort by
            </span>
            <div className="sb-subopt-btns">
              {sortKeys.map(({ key, label }) => (
                <button
                  key={key}
                  className={`sb-subopt-btn ${algoOptions.sortKey === key ? "sb-subopt-active" : ""}`}
                  onClick={() => onAlgoOptionsChange({ sortKey: key })}
                  style={
                    algoOptions.sortKey === key
                      ? {
                          background: algoCfg.color,
                          color: "white",
                          borderColor: algoCfg.color,
                        }
                      : {}
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          className="sb-algo-active-badge"
          style={{ borderColor: algoCfg.border }}
        >
          <span className="sb-algo-dot" style={{ background: algoCfg.color }} />
          <span style={{ fontSize: 11, color: "#6b7280" }}>
            Active:{" "}
            <strong style={{ color: algoCfg.color }}>
              {algoCfg.title.split("—")[0].trim()}
            </strong>
          </span>
          <span
            className="sb-algo-complexity"
            style={{ background: `${algoCfg.color}15`, color: algoCfg.color }}
          >
            {algoCfg.complexity}
          </span>
        </div>
      </div>

      <div className="sb-search">
        <span className="sb-search-icon">🔍</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search stations…"
        />
        {search && (
          <button className="sb-search-clear" onClick={() => setSearch("")}>
            ×
          </button>
        )}
      </div>

      <div className="sb-filters">
        {["all", "available", "fast", "open"].map((f) => (
          <button
            key={f}
            className={`sb-filter ${filter === f ? "sb-filter-active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f === "all"
              ? "All"
              : f === "available"
                ? "✅ Free"
                : f === "fast"
                  ? "⚡ Fast"
                  : "🕐 24/7"}
          </button>
        ))}
      </div>

      {algorithm === "bfs" && userLocation && (
        <div className="sb-bfs-banner">
          <span className="sb-bfs-icon">📡</span>
          <div>
            <strong>BFS: Nearest 5 Stations</strong>
            <p>
              {algoOptions.radiusKm === Infinity
                ? "Sabse paas ke 5 stations"
                : `${algoOptions.radiusKm}km radius mein stations`}
            </p>
          </div>
          <span className="sb-bfs-count">
            {Math.min(displayStations.length, 5)}
          </span>
        </div>
      )}

      {algorithm === "dfs" && userLocation && (
        <div className="sb-dfs-banner">
          <span className="sb-dfs-icon">🌿</span>
          <div>
            <strong>DFS: Connected Clusters</strong>
            <p>
              {new Set(Object.values(componentMap)).size} connected components
            </p>
          </div>
        </div>
      )}

      {algorithm === "merge-sort" && userLocation && (
        <div className="sb-ms-banner">
          <span>🔀</span>
          <div>
            <strong>
              Sorted by:{" "}
              {algoOptions.sortKey === "distance"
                ? "📏 Distance"
                : algoOptions.sortKey === "price"
                  ? "₹ Price (Low→High)"
                  : "⭐ Rating (High→Low)"}
            </strong>
          </div>
        </div>
      )}

      <div className="sb-list">
        {displayStations.length === 0 ? (
          <div className="sb-empty">
            <span>🔌</span>
            <span>
              {userLocation ? "Koi station nahi mila" : "Location set karein"}
            </span>
          </div>
        ) : (
          displayStations.map((s, i) => (
            <StationCard
              key={s.id}
              station={s}
              index={i}
              isNearest={i === 0 && userLocation && algorithm !== "merge-sort"}
              isActive={activeStation?.id === s.id}
              userLocation={userLocation}
              onClick={onSelectStation}
              onRoute={onShowRoute}
              algorithm={algorithm}
              componentId={componentMap[s.id]}
            />
          ))
        )}
      </div>
    </aside>
  );
}
