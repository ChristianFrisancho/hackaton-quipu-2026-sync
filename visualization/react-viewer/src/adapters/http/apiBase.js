// Optional backend origin for split deployments such as AWS Amplify Hosting + AWS App Runner.
// Empty by default so local Vite dev, Docker/Caddy, and Amplify reverse-proxy rewrites use same-origin paths.
export function apiBase() {
  const raw = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env.VITE_API_BASE || "" : "";
  return raw.replace(/\/+$/, "");
}

export function resolveAssetUrl(path, base = apiBase()) {
  if (!path || /^https?:\/\//.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return base ? `${base}${normalized}` : normalized;
}
