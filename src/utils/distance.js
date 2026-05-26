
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

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function getAvailabilityStatus(available, total) {
  if (available === 0) return { label: "Full", color: "#ef4444" };
  if (available / total <= 0.3) return { label: "Low", color: "#f97316" };
  return { label: "Available", color: "#22c55e" };
}



function buildGraph(nodes) {
  const graph = {};
  nodes.forEach((n) => (graph[n.id] = []));
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const d = haversineDistance(a.lat, a.lng, b.lat, b.lng);
      graph[a.id].push({ to: b.id, weight: d });
      graph[b.id].push({ to: a.id, weight: d });
    }
  }
  return graph;
}



function sortByHaversine(stations, userLat, userLng) {
  return stations
    .map((s) => ({
      ...s,
      distance: haversineDistance(userLat, userLng, s.lat, s.lng),
      algorithmInfo: { name: "Haversine", complexity: "O(n)", hops: 1 },
    }))
    .sort((a, b) => a.distance - b.distance);
}



function dijkstra(graph, sourceId, nodes) {
  const dist = {};
  const prev = {};
  const visited = new Set();

  nodes.forEach((n) => (dist[n.id] = Infinity));
  dist[sourceId] = 0;

  const pq = [{ id: sourceId, d: 0 }];

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { id: u } = pq.shift();
    if (visited.has(u)) continue;
    visited.add(u);

    for (const { to, weight } of graph[u] || []) {
      if (visited.has(to)) continue;
      const alt = dist[u] + weight;
      if (alt < dist[to]) {
        dist[to] = alt;
        prev[to] = u;
        pq.push({ id: to, d: alt });
      }
    }
  }
  return { dist, prev };
}

function countHops(prev, targetId, sourceId) {
  let hops = 0;
  let cur = targetId;
  while (cur && cur !== sourceId) {
    cur = prev[cur];
    hops++;
    if (hops > 100) break;
  }
  return hops;
}

function sortByDijkstra(stations, userLat, userLng) {
  const userNode = { id: "user", lat: userLat, lng: userLng };
  const nodes = [userNode, ...stations.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng }))];
  const graph = buildGraph(nodes);
  const { dist, prev } = dijkstra(graph, "user", nodes);

  return stations
    .map((s) => ({
      ...s,
      distance:
        dist[s.id] === Infinity
          ? haversineDistance(userLat, userLng, s.lat, s.lng)
          : dist[s.id],
      algorithmInfo: {
        name: "Dijkstra",
        complexity: "O((V+E) log V)",
        hops: countHops(prev, s.id, "user"),
      },
    }))
    .sort((a, b) => a.distance - b.distance);
}



function mergeSort(arr, compareFn) {
  if (arr.length <= 1) return arr;
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid), compareFn);
  const right = mergeSort(arr.slice(mid), compareFn);
  return merge(left, right, compareFn);
}

function merge(left, right, compareFn) {
  const result = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (compareFn(left[i], right[j]) <= 0) {
      result.push(left[i++]);
    } else {
      result.push(right[j++]);
    }
  }
  return [...result, ...left.slice(i), ...right.slice(j)];
}


function sortByMergeSort(stations, userLat, userLng, sortKey = "distance") {
  const withDistance = stations.map((s) => ({
    ...s,
    distance: haversineDistance(userLat, userLng, s.lat, s.lng),
    algorithmInfo: {
      name: "Merge Sort",
      complexity: "O(n log n)",
      hops: 1,
      sortKey,
    },
  }));

  const compareFns = {
    distance: (a, b) => a.distance - b.distance,
    price: (a, b) => a.pricePerUnit - b.pricePerUnit,
    rating: (a, b) => b.rating - a.rating, 
  };

  return mergeSort(withDistance, compareFns[sortKey] || compareFns.distance);
}


function dfsExplore(graph, startId, allNodes) {
  const visited = [];
  const visitedSet = new Set();
  const stack = [startId];
  const depthMap = { [startId]: 0 };

  while (stack.length > 0) {
    const cur = stack.pop();
    if (visitedSet.has(cur)) continue;
    visitedSet.add(cur);
    visited.push(cur);

   
    const neighbors = [...(graph[cur] || [])].sort((a, b) => a.weight - b.weight);
    for (const { to } of neighbors) {
      if (!visitedSet.has(to)) {
        depthMap[to] = (depthMap[cur] || 0) + 1;
        stack.push(to);
      }
    }
  }

  return { order: visited, depthMap };
}

function sortByDFS(stations, userLat, userLng) {
  const userNode = { id: "user", lat: userLat, lng: userLng };
  const nodes = [userNode, ...stations.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng }))];
  const graph = buildGraph(nodes);
  const { order, depthMap } = dfsExplore(graph, "user", nodes);


  const orderMap = {};
  order.forEach((id, idx) => (orderMap[id] = idx));

  return stations
    .map((s) => ({
      ...s,
      distance: haversineDistance(userLat, userLng, s.lat, s.lng),
      dfsOrder: orderMap[s.id] ?? 999,
      algorithmInfo: {
        name: "DFS",
        complexity: "O(V + E)",
        hops: depthMap[s.id] ?? 1,
        visitOrder: orderMap[s.id] ?? 999,
      },
    }))
    .sort((a, b) => a.dfsOrder - b.dfsOrder);
}

function bfsWithinRadius(graph, startId, nodes, radiusKm, nodeDistMap) {
  const visited = [];
  const visitedSet = new Set([startId]);
  const queue = [startId];
  const levelMap = { [startId]: 0 };

  while (queue.length > 0) {
    const cur = queue.shift();
    visited.push(cur);

    const neighbors = [...(graph[cur] || [])].sort((a, b) => a.weight - b.weight);
    for (const { to } of neighbors) {
      if (!visitedSet.has(to)) {
        // Only add if within radius from user
        const distFromUser = nodeDistMap[to] ?? Infinity;
        if (distFromUser <= radiusKm) {
          visitedSet.add(to);
          levelMap[to] = (levelMap[cur] || 0) + 1;
          queue.push(to);
        }
      }
    }
  }

  return { order: visited, levelMap };
}


export function getStationsInRadius(stations, userLat, userLng, radiusKm = 5) {
  const withDist = stations.map((s) => ({
    ...s,
    distance: haversineDistance(userLat, userLng, s.lat, s.lng),
  }));
  return withDist.filter((s) => s.distance <= radiusKm);
}

function sortByBFS(stations, userLat, userLng, radiusKm = Infinity) {
  const userNode = { id: "user", lat: userLat, lng: userLng };
  const nodes = [userNode, ...stations.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng }))];
  const graph = buildGraph(nodes);

 
  const nodeDistMap = {};
  nodes.forEach((n) => {
    nodeDistMap[n.id] = n.id === "user" ? 0 : haversineDistance(userLat, userLng, n.lat, n.lng);
  });

  const { order, levelMap } = bfsWithinRadius(graph, "user", nodes, radiusKm, nodeDistMap);

  const orderMap = {};
  order.forEach((id, idx) => (orderMap[id] = idx));

  return stations
    .map((s) => ({
      ...s,
      distance: nodeDistMap[s.id],
      bfsOrder: orderMap[s.id] ?? 999,
      withinRadius: nodeDistMap[s.id] <= radiusKm,
      algorithmInfo: {
        name: "BFS",
        complexity: "O(V + E)",
        hops: levelMap[s.id] ?? 1,
        visitOrder: orderMap[s.id] ?? 999,
        radiusKm,
      },
    }))
    .sort((a, b) => {
      
      if (a.withinRadius && !b.withinRadius) return -1;
      if (!a.withinRadius && b.withinRadius) return 1;
      return a.bfsOrder - b.bfsOrder;
    });
}



export const ALGORITHMS = [
  {
    id: "dijkstra",
    label: "Dijkstra",
    shortLabel: "Dijkstra",
    emoji: "🔵",
    description: "Shortest path from user to every station via weighted graph.",
    complexity: "O((V+E) log V)",
    category: "path",
  },
  {
    id: "merge-sort",
    label: "Merge Sort",
    shortLabel: "Merge Sort",
    emoji: "🔀",
    description: "Sort stations by distance, price, or rating using merge sort.",
    complexity: "O(n log n)",
    category: "sort",
  },
  {
    id: "dfs",
    label: "DFS",
    shortLabel: "DFS",
    emoji: "🌿",
    description: "Explore connected charging network depth-first.",
    complexity: "O(V + E)",
    category: "graph",
  },
  {
    id: "bfs",
    label: "BFS",
    shortLabel: "BFS",
    emoji: "📡",
    description: "Find all stations within a fixed radius (5km / 10km).",
    complexity: "O(V + E)",
    category: "graph",
  },
  {
    id: "haversine",
    label: "Haversine",
    shortLabel: "Haversine",
    emoji: "📐",
    description: "Direct great-circle distance formula. Fast baseline.",
    complexity: "O(n)",
    category: "formula",
  },
];

export function sortByDistance(
  stations,
  userLat,
  userLng,
  algorithm = "dijkstra",
  options = {}
) {
  switch (algorithm) {
    case "dijkstra":
      return sortByDijkstra(stations, userLat, userLng);
    case "merge-sort":
      return sortByMergeSort(stations, userLat, userLng, options.sortKey || "distance");
    case "dfs":
      return sortByDFS(stations, userLat, userLng);
    case "bfs":
      return sortByBFS(stations, userLat, userLng, options.radiusKm ?? Infinity);
    default:
      return sortByHaversine(stations, userLat, userLng);
  }
}