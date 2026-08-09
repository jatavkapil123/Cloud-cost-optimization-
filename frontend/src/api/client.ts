const BASE = "";

function authHeaders() {
  const token = localStorage.getItem("token");
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export async function signup(email: string, password: string) {
  const res = await fetch(`${BASE}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error((await res.json()).detail);
  return res.json();
}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error((await res.json()).detail);
  return res.json();
}

export async function getAnalyses() {
  const res = await fetch(`${BASE}/analyses`, { headers: authHeaders() });
  if (!res.ok) throw new Error("Failed to fetch analyses");
  return res.json();
}

export async function getAnalysis(id: number) {
  const res = await fetch(`${BASE}/analyses/${id}`, { headers: authHeaders() });
  if (!res.ok) throw new Error("Not found");
  return res.json();
}

export async function getOptimizations() {
  const res = await fetch(`${BASE}/optimizations`, { headers: authHeaders() });
  if (!res.ok) throw new Error("Failed to fetch optimizations");
  return res.json();
}

export async function getOptimization(id: number) {
  const res = await fetch(`${BASE}/optimizations/${id}`, { headers: authHeaders() });
  if (!res.ok) throw new Error("Not found");
  return res.json();
}

export function startScan(
  cloud: string,
  scope: string,
  onMessage: (msg: Record<string, unknown>) => void
): WebSocket {
  const token = localStorage.getItem("token");
  const wsBase = `ws://${window.location.hostname}:8000`;
  const ws = new WebSocket(`${wsBase}/ws/scan`);
  ws.onopen = () => ws.send(JSON.stringify({ token, cloud, scope }));
  ws.onmessage = (e) => onMessage(JSON.parse(e.data));
  return ws;
}

export function startOptimize(
  cloud: string,
  scope: string,
  onMessage: (msg: Record<string, unknown>) => void
): WebSocket {
  const token = localStorage.getItem("token");
  const wsBase = `ws://${window.location.hostname}:8000`;
  const ws = new WebSocket(`${wsBase}/ws/optimize`);
  ws.onopen = () => ws.send(JSON.stringify({ token, cloud, scope }));
  ws.onmessage = (e) => onMessage(JSON.parse(e.data));
  return ws;
}
