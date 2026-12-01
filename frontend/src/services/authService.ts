import { buildApiUrl } from "./config";

const TOKEN_KEY = "vw_auth_token";
const USER_KEY = "vw_auth_user";

export type UserRole = "doctor" | "nurse" | "patient" | "admin";

export interface AuthUser {
  id?: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string;
  hospital_id?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  role?: UserRole;
  department?: string;
  phone?: string;
  age?: number;
}

export const authService = {
  async login(email: string, password: string): Promise<AuthUser> {
    const response = await fetch(buildApiUrl("/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      let errorMsg = "Login failed";
      try {
        const error = await response.json();
        errorMsg = error.detail || errorMsg;
      } catch {
        // ignore
      }
      throw new Error(errorMsg);
    }

    const data = await response.json();
    const user: AuthUser = {
      id: data.id,
      email: data.email,
      name: data.name,
      role: (data.role || "patient").toLowerCase() as UserRole,
      department: data.department || "General",
      hospital_id: data.hospital_id,
    };

    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));

    return user;
  },

  async register(payload: RegisterPayload): Promise<AuthUser> {
    const response = await fetch(buildApiUrl("/auth/register"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errorMsg = "Registration failed";
      try {
        const error = await response.json();
        errorMsg = error.detail || errorMsg;
      } catch {
        // ignore
      }
      throw new Error(errorMsg);
    }

    const data = await response.json();
    const user: AuthUser = {
      id: data.id,
      email: data.email,
      name: data.name,
      role: (data.role || "patient").toLowerCase() as UserRole,
      department: data.department || "General",
      hospital_id: data.hospital_id,
    };

    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));

    return user;
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  getUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      const u = JSON.parse(raw);
      if (!u.role) u.role = "doctor"; // fallback
      return u as AuthUser;
    } catch {
      return null;
    }
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  },
};
