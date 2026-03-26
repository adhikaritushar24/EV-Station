export function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

export function sortByDistance(stations, userLat, userLng) {
  return stations
    .map((station) => ({
      ...station,
      distance: haversineDistance(userLat, userLng, station.lat, station.lng),
    }))
    .sort((a, b) => a.distance - b.distance);
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function getAvailabilityStatus(available, total) {
  if (available === 0) return { label: "Full", color: "#ef4444" };
  if (available / total <= 0.3) return { label: "Low", color: "#f97316" };
  return { label: "Available", color: "#22c55e" };
}