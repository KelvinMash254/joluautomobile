export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const response = await fetch(path, {
    ...options,
    body,
    headers,
    credentials: "same-origin",
  });
  const contentType = response.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const data = payload && typeof payload === "object" ? payload as { error?: { message?: string } } : null;
    throw new ApiError(data?.error?.message ?? `Request failed (${response.status}).`, response.status);
  }
  return payload as T;
}

export interface Vehicle {
  id: string;
  kind: "new" | "used" | "rental";
  title: string;
  make: string;
  model: string;
  year: number;
  bodyType: string;
  description: string;
  price: number | null;
  currency: string;
  specifications: Record<string, string>;
  rentalRates: Record<string, number>;
  status: string;
  images: Array<{ id: string; url: string; altText: string; sortOrder: number }>;
}

export interface ListingResponse {
  items: Vehicle[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  vehicleId: string;
  vehicleTitle: string;
  customerName: string;
  email: string;
  phone: string;
  startDate: string;
  endDate: string;
  dailyRate: number;
  total: number;
  currency: string;
  notes: string;
  status: string;
  createdAt: string;
}

export interface QuoteRequest {
  id: string;
  vehicleId: string;
  vehicleTitle: string;
  configurationId: string | null;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  createdAt: string;
}
