import { createContext } from "react";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: "customer" | "manager" | "admin";
  permissions: string[];
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  fullName: string;
}

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  signIn: (credentials: Credentials) => Promise<AuthUser>;
  register: (registration: Registration) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
