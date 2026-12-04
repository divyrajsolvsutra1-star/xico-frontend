import type {
  AuthUser,
  BootstrapPayload,
  CashTransaction,
  Order,
  Product,
  Settings,
  StockMovement,
} from "@/types/xico";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

export const xicoApi = {
  getCurrentUser() {
    return request<{ user: AuthUser | null }>("/api/auth/me");
  },
  login(email: string, password: string) {
    return request<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  logout() {
    return request<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
  },
  getBootstrap(today?: string) {
    const query = today ? `?today=${encodeURIComponent(today)}` : "";
    return request<BootstrapPayload>(`/api/bootstrap${query}`);
  },
  createOrder(data: Partial<Order>, today: string) {
    return request<{ order: Order }>(
      `/api/orders?today=${encodeURIComponent(today)}`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  },
  updateOrder(id: string, data: Partial<Order>, today: string) {
    return request<{ order: Order }>(
      `/api/orders/${id}?today=${encodeURIComponent(today)}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
  },
  markOrderPaymentReceived(
    id: string,
    payload: { recordCash: boolean; mode?: string; date?: string; category?: string },
    today: string,
  ) {
    return request<{ order: Order }>(
      `/api/orders/${id}/payment-received?today=${encodeURIComponent(today)}`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },
  deleteOrder(id: string) {
    return request<{ ok: boolean }>(`/api/orders/${id}`, { method: "DELETE" });
  },
  createProduct(data: Partial<Product>, today: string) {
    return request<{ product: Product }>(
      `/api/products?today=${encodeURIComponent(today)}`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  },
  updateProduct(id: string, data: Partial<Product>, today: string) {
    return request<{ product: Product }>(
      `/api/products/${id}?today=${encodeURIComponent(today)}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
  },
  deleteProduct(id: string) {
    return request<{ ok: boolean }>(`/api/products/${id}`, { method: "DELETE" });
  },
  createStockMovement(data: Partial<StockMovement>, today: string) {
    return request<{ movement: StockMovement }>(
      `/api/stock-movements?today=${encodeURIComponent(today)}`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  },
  updateStockMovement(id: string, data: Partial<StockMovement>, today: string) {
    return request<{ movement: StockMovement }>(
      `/api/stock-movements/${id}?today=${encodeURIComponent(today)}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
  },
  deleteStockMovement(id: string) {
    return request<{ ok: boolean }>(`/api/stock-movements/${id}`, {
      method: "DELETE",
    });
  },
  createCash(data: Partial<CashTransaction>, today: string) {
    return request<{ transaction: CashTransaction }>(
      `/api/cash?today=${encodeURIComponent(today)}`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  },
  updateCash(id: string, data: Partial<CashTransaction>, today: string) {
    return request<{ transaction: CashTransaction }>(
      `/api/cash/${id}?today=${encodeURIComponent(today)}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
  },
  deleteCash(id: string) {
    return request<{ ok: boolean }>(`/api/cash/${id}`, { method: "DELETE" });
  },
  updateSettings(data: Partial<Settings>) {
    return request<{ settings: Settings }>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
};
