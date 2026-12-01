export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://opticare-production.up.railway.app";

export function ensureHttpsUrl(url: string): string {
  // Keep localhost / 127.0.0.1 on HTTP for local development
  if (url.includes("localhost") || url.includes("127.0.0.1")) {
    return url;
  }
  return url.replace(/^http:/, "https:");
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${ensureHttpsUrl(API_BASE_URL)}${normalizedPath}`;
}
