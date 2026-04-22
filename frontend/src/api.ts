import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

const DEVICE_KEY = "off_clone_device_id";

export async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_KEY);
  if (!id) {
    id =
      "dev-" +
      Math.random().toString(36).slice(2) +
      "-" +
      Date.now().toString(36);
    await AsyncStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export type ProductSummary = {
  barcode: string;
  name: string;
  brand?: string | null;
  image_url?: string | null;
  nutriscore?: string | null;
  nova_group?: number | null;
  ecoscore?: string | null;
  quantity?: string | null;
};

export type Nutriments = {
  energy_kcal_100g?: number | null;
  fat_100g?: number | null;
  saturated_fat_100g?: number | null;
  carbohydrates_100g?: number | null;
  sugars_100g?: number | null;
  fiber_100g?: number | null;
  proteins_100g?: number | null;
  salt_100g?: number | null;
  sodium_100g?: number | null;
};

export type ProductDetail = {
  barcode: string;
  name: string;
  brand?: string | null;
  image_url?: string | null;
  image_front_url?: string | null;
  image_ingredients_url?: string | null;
  image_nutrition_url?: string | null;
  nutriscore?: string | null;
  nova_group?: number | null;
  ecoscore?: string | null;
  quantity?: string | null;
  categories: string[];
  ingredients_text?: string | null;
  allergens: string[];
  labels: string[];
  packaging?: string | null;
  countries: string[];
  stores?: string | null;
  nutriments: Nutriments;
  serving_size?: string | null;
  is_user_contributed?: boolean;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status}: ${text || res.statusText}`);
  }
  return (await res.json()) as T;
}

export const api = {
  getProduct: (barcode: string) =>
    request<ProductDetail>(`/products/barcode/${encodeURIComponent(barcode)}`),
  search: (q: string) =>
    request<ProductSummary[]>(`/products/search?q=${encodeURIComponent(q)}`),
  featured: () => request<ProductSummary[]>(`/products/featured`),

  addFavorite: (deviceId: string, product: ProductSummary) =>
    request<ProductSummary>(`/favorites`, {
      method: "POST",
      body: JSON.stringify({ device_id: deviceId, product }),
    }),
  removeFavorite: (deviceId: string, barcode: string) =>
    request<{ deleted: number }>(
      `/favorites/${encodeURIComponent(deviceId)}/${encodeURIComponent(barcode)}`,
      { method: "DELETE" }
    ),
  listFavorites: (deviceId: string) =>
    request<ProductSummary[]>(`/favorites/${encodeURIComponent(deviceId)}`),

  addHistory: (deviceId: string, product: ProductSummary) =>
    request<ProductSummary>(`/history`, {
      method: "POST",
      body: JSON.stringify({ device_id: deviceId, product }),
    }),
  listHistory: (deviceId: string) =>
    request<ProductSummary[]>(`/history/${encodeURIComponent(deviceId)}`),
  clearHistory: (deviceId: string) =>
    request<{ deleted: number }>(
      `/history/${encodeURIComponent(deviceId)}`,
      { method: "DELETE" }
    ),

  contribute: (payload: {
    barcode: string;
    name: string;
    brand?: string;
    image_url?: string;
    ingredients_text?: string;
    quantity?: string;
    categories?: string[];
  }) =>
    request<ProductDetail>(`/contribute`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export function detailToSummary(d: ProductDetail): ProductSummary {
  return {
    barcode: d.barcode,
    name: d.name,
    brand: d.brand ?? null,
    image_url: d.image_front_url || d.image_url || null,
    nutriscore: d.nutriscore ?? null,
    nova_group: d.nova_group ?? null,
    ecoscore: d.ecoscore ?? null,
    quantity: d.quantity ?? null,
  };
}
