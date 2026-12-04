"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import toast from "react-hot-toast";
import { xicoApi } from "@/lib/api";
import type {
  AuthUser,
  BootstrapPayload,
  CashTransaction,
  Order,
  Product,
  Settings,
  StockMovement,
} from "@/types/xico";

export type MasterKey =
  | "leadSources"
  | "telecallers"
  | "couriers"
  | "paymentModes"
  | "cashModes"
  | "cashCategories"
  | "stockReasons";

export interface MasterModalOptions {
  masterKey: MasterKey;
  initialName?: string;
  initialType?: "IN" | "OUT";
  editingIndex?: number | null;
  onSaved?: (name: string, defaultType?: "IN" | "OUT") => void;
}

export type ToastType = "success" | "error" | "info";

interface XicoContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  data: BootstrapPayload | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  todayDate: string;
  setTodayDate: (date: string) => void;
  refreshData: (silent?: boolean) => Promise<void>;
  notify: (message: string, type?: ToastType) => void;
  // Quick modals
  orderModal: { open: boolean; editing: Order | null };
  openOrderModal: (editing?: Order | null) => void;
  closeOrderModal: () => void;
  cashModal: { open: boolean; editing: CashTransaction | null };
  openCashModal: (editing?: CashTransaction | null) => void;
  closeCashModal: () => void;
  stockModal: { open: boolean; editing: StockMovement | null };
  openStockModal: (editing?: StockMovement | null) => void;
  closeStockModal: () => void;
  productModal: {
    open: boolean;
    editing: Product | null;
    onSaved?: (product: Product) => void;
  };
  openProductModal: (
    editing?: Product | null,
    onSaved?: (product: Product) => void,
  ) => void;
  closeProductModal: () => void;
  masterModal: { open: boolean } & Partial<MasterModalOptions>;
  openMasterModal: (options: MasterModalOptions) => void;
  closeMasterModal: () => void;
  // Mutations
  saveOrder: (payload: Partial<Order>, id?: string) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  markOrderPayment: (
    id: string,
    payload: { recordCash: boolean; mode?: string; date?: string; category?: string },
  ) => Promise<void>;
  saveProduct: (payload: Partial<Product>, id?: string) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  saveStockMovement: (payload: Partial<StockMovement>, id?: string) => Promise<void>;
  deleteStockMovement: (id: string) => Promise<void>;
  saveCash: (payload: Partial<CashTransaction>, id?: string) => Promise<void>;
  deleteCash: (id: string) => Promise<void>;
  saveSettings: (payload: Partial<Settings>) => Promise<void>;
}

const XicoContext = createContext<XicoContextValue | null>(null);

export function XicoProvider({ children }: { children: React.ReactNode }) {
  const [todayOverride, setTodayOverride] = useState<string>("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const todayDate = todayOverride || data?.dashboard?.todayStr || "";
  const setTodayDate = useCallback((date: string) => {
    setTodayOverride(date);
  }, []);

  const [orderModal, setOrderModal] = useState<{ open: boolean; editing: Order | null }>({
    open: false,
    editing: null,
  });
  const [cashModal, setCashModal] = useState<{
    open: boolean;
    editing: CashTransaction | null;
  }>({ open: false, editing: null });
  const [stockModal, setStockModal] = useState<{
    open: boolean;
    editing: StockMovement | null;
  }>({ open: false, editing: null });
  const [productModal, setProductModal] = useState<{
    open: boolean;
    editing: Product | null;
    onSaved?: (product: Product) => void;
  }>({ open: false, editing: null });
  const [masterModal, setMasterModal] = useState<
    { open: boolean } & Partial<MasterModalOptions>
  >({ open: false });

  const notify = useCallback(
      (message: string, type: ToastType = "success") => {
        if (type === "error") {
          toast.error(message);
        } else if (type === "info") {
          toast(message);
        } else {
          toast.success(message);
        }
      },
        [],
  );

  const refreshData = useCallback(
    async (silent = false) => {
      if (!user) return;
      try {
        if (silent) setRefreshing(true);
        else setLoading((prev) => (data === null ? true : prev));
        setError(null);
        const payload = await xicoApi.getBootstrap(todayOverride);
        setData(payload);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to load data";
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [todayOverride, data, user],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { user: currentUser } = await xicoApi.getCurrentUser();
        if (!cancelled) {
          setUser(currentUser);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Backend unavailable");
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    (async () => {
      try {
        setRefreshing(true);
        const payload = await xicoApi.getBootstrap(todayOverride);
        if (!cancelled) {
          setData(payload);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Backend unavailable");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [todayOverride, user]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await xicoApi.login(email, password);
    setError(null);
    setLoading(true);
    setUser(result.user);
  }, []);

  const logout = useCallback(async () => {
    await xicoApi.logout();
    setUser(null);
    setData(null);
    setError(null);
  }, []);

  const reloadNow = useCallback(async () => {
    const payload = await xicoApi.getBootstrap(todayOverride);
    setData(payload);
    setError(null);
  }, [todayOverride]);

  const reloadAfterMutation = useCallback(async () => {
    try {
      await reloadNow();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not refresh saved data.";
      setError(message);
      notify(`Saved successfully, but refresh failed: ${message}`, "error");
    }
  }, [reloadNow, notify]);

  const saveOrder = useCallback(
    async (payload: Partial<Order>, id?: string) => {
      if (id) {
        await xicoApi.updateOrder(id, payload, todayDate);
        notify("Order updated");
      } else {
        await xicoApi.createOrder(payload, todayDate);
        notify("New order created");
      }
      await reloadAfterMutation();
    },
    [todayDate, notify, reloadAfterMutation],
  );

  const deleteOrder = useCallback(
    async (id: string) => {
      await xicoApi.deleteOrder(id);
      notify("Order deleted");
      await reloadAfterMutation();
    },
    [notify, reloadAfterMutation],
  );

  const markOrderPayment = useCallback(
    async (
      id: string,
      payload: { recordCash: boolean; mode?: string; date?: string; category?: string },
    ) => {
      await xicoApi.markOrderPaymentReceived(id, payload, todayDate);
      notify(
        payload.recordCash
          ? "Payment marked Yes & Cash IN recorded"
          : "Payment marked Yes",
      );
      await reloadAfterMutation();
    },
    [todayDate, notify, reloadAfterMutation],
  );

  const saveProduct = useCallback(
    async (payload: Partial<Product>, id?: string): Promise<Product> => {
      let saved: Product;
      if (id) {
        const res = await xicoApi.updateProduct(id, payload, todayDate);
        saved = res.product;
        notify("Product updated");
      } else {
        const res = await xicoApi.createProduct(payload, todayDate);
        saved = res.product;
        notify("Product added");
      }
      await reloadAfterMutation();
      return saved;
    },
    [todayDate, notify, reloadAfterMutation],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      await xicoApi.deleteProduct(id);
      notify("Product deleted");
      await reloadAfterMutation();
    },
    [notify, reloadAfterMutation],
  );

  const saveStockMovement = useCallback(
    async (payload: Partial<StockMovement>, id?: string) => {
      if (id) {
        await xicoApi.updateStockMovement(id, payload, todayDate);
        notify("Stock movement updated");
      } else {
        await xicoApi.createStockMovement(payload, todayDate);
        notify("Stock movement recorded");
      }
      await reloadAfterMutation();
    },
    [todayDate, notify, reloadAfterMutation],
  );

  const deleteStockMovement = useCallback(
    async (id: string) => {
      await xicoApi.deleteStockMovement(id);
      notify("Stock movement deleted");
      await reloadAfterMutation();
    },
    [notify, reloadAfterMutation],
  );

  const saveCash = useCallback(
    async (payload: Partial<CashTransaction>, id?: string) => {
      if (id) {
        await xicoApi.updateCash(id, payload, todayDate);
        notify("Cash entry updated");
      } else {
        await xicoApi.createCash(payload, todayDate);
        notify("Cash entry added");
      }
      await reloadAfterMutation();
    },
    [todayDate, notify, reloadAfterMutation],
  );

  const deleteCash = useCallback(
    async (id: string) => {
      await xicoApi.deleteCash(id);
      notify("Cash entry deleted");
      await reloadAfterMutation();
    },
    [notify, reloadAfterMutation],
  );

  const saveSettings = useCallback(
    async (payload: Partial<Settings>) => {
      await xicoApi.updateSettings(payload);
      notify("Settings saved");
      await reloadAfterMutation();
    },
    [notify, reloadAfterMutation],
  );

  return (
    <XicoContext.Provider
      value={{
        user,
        authLoading,
        login,
        logout,
        data,
        loading,
        refreshing,
        error,
        todayDate,
        setTodayDate,
        refreshData,
        notify,
        orderModal,
        openOrderModal: (editing = null) =>
          setOrderModal({ open: true, editing }),
        closeOrderModal: () => setOrderModal({ open: false, editing: null }),
        cashModal,
        openCashModal: (editing = null) => setCashModal({ open: true, editing }),
        closeCashModal: () => setCashModal({ open: false, editing: null }),
        stockModal,
        openStockModal: (editing = null) =>
          setStockModal({ open: true, editing }),
        closeStockModal: () => setStockModal({ open: false, editing: null }),
        productModal,
        openProductModal: (editing = null, onSaved) =>
          setProductModal({ open: true, editing, onSaved }),
        closeProductModal: () =>
          setProductModal({ open: false, editing: null, onSaved: undefined }),
        masterModal,
        openMasterModal: (options) =>
          setMasterModal({ open: true, ...options }),
        closeMasterModal: () => setMasterModal({ open: false }),
        saveOrder,
        deleteOrder,
        markOrderPayment,
        saveProduct,
        deleteProduct,
        saveStockMovement,
        deleteStockMovement,
        saveCash,
        deleteCash,
        saveSettings,
      }}
    >
      {children}
    </XicoContext.Provider>
  );
}

export function useXico() {
  const ctx = useContext(XicoContext);
  if (!ctx) throw new Error("useXico must be used inside XicoProvider");
  return ctx;
}
