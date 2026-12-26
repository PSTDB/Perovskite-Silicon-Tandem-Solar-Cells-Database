// API configuration for the GitHub Pages frontend.
// The Flask API remains hosted on PythonAnywhere.
const API_BASE = "https://sptdlab.pythonanywhere.com";
const TOKEN_KEY = "sptd_api_token";

function getToken() { return sessionStorage.getItem(TOKEN_KEY); }
function setToken(token) { sessionStorage.setItem(TOKEN_KEY, token); }
function clearToken() { sessionStorage.removeItem(TOKEN_KEY); }

async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    mode: "cors",
    cache: "no-store"
  });
  if (response.status === 401) {
    clearToken();
    if (!location.pathname.endsWith("index.html") && location.pathname !== "/") {
      location.href = "./index.html";
    }
  }
  return response;
}

async function requireUser(allowedRoles = null) {
  const token = getToken();
  if (!token) { location.href = "./index.html"; return null; }
  const response = await apiFetch("/api/session");
  if (!response.ok) { clearToken(); location.href = "./index.html"; return null; }
  const user = await response.json();
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    location.href = "./dashboard.html";
    return null;
  }
  return user;
}

async function logoutAndGoHome() {
  try { await apiFetch("/logout", { method: "POST" }); } catch (_) {}
  clearToken();
  location.href = "./index.html";
}
