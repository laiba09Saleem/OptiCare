import { authService } from "./authService";
import { buildApiUrl } from "./config";

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = authService.getToken();
  const res = await fetch(buildApiUrl(path), {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    authService.logout();
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please sign in again.");
  }
  if (!res.ok) {
    let errorText = `API error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) {
        errorText = `API error ${res.status}: ${body.detail}`;
      }
    } catch {
      // ignore parse errors
    }
    throw new Error(errorText);
  }
  return res.json() as Promise<T>;
}
