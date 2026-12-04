export interface AuthUser {
  email: string;
}

export type OrderStatus =
  | "New"
  | "Confirmed"
  | "Shipped"
  | "Delivered"
  | "RTO"
  | "Cancelled";

export interface CashCategoryConfig {
  name: string;
  defaultType: "IN" | "OUT";
}

export interface StockReasonConfig {
  name: string;
  defaultType: "IN" | "OUT";
}

export interface Settings {
  _id?: string;
  key: string;
  businessName: string;
  tagline: string;
  businessPhone?: string;
  businessEmail?: string;
  reportStartDate: string;
  gstRate: number;
  openingCashBalance: number;
  nextOrderId: number;
  leadSources: string[];
  orderStatuses: OrderStatus[];
  paymentModes: string[];
  paymentReceivedOptions: string[];
  telecallers: string[];
  couriers: string[];
  cashCategories: CashCategoryConfig[];
  cashModes: string[];
  stockReasons: StockReasonConfig[];
}

export interface Product {
  _id: string;
  code: string;
  name: string;
  mrp: number;
  sellingPrice: number;
  costPerUnit: number;
  openingStock: number;
  reorderLevel: number;
  isActive: boolean;
  // Computed fields
  stockIn: number;
  sold: number;
  otherOut: number;
  currentStock: number;
  booked: number;
  availableToSell: number;
  stockStatus: "OK" | "LOW STOCK" | "OUT OF STOCK";
  stockValue: number;
  exGstPrice: number;
  marginPerUnit: number;
  marginPercent: number;
}

export interface OrderItem {
  productId?: string;
  productCode: string;
  productName: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export interface Order {
  _id: string;
  orderId: number;
  orderDate: string;
  day: string;
  customerName: string;
  phone: string;
  email?: string;
  city: string;
  state: string;
  leadSource: string;
  telecaller: string;
  items: OrderItem[];
  discount: number;
  shippingCharged: number;
  paymentMode: string;
  orderStatus: OrderStatus;
  courier: string;
  awbNumber: string;
  shipDate: string;
  deliveredOrReturnedDate: string;
  paymentReceived: string;
  courierCost: number;
  notes: string;
  // Computed fields
  totalUnits: number;
  itemsValue: number;
  orderTotal: number;
  productCost: number;
  daysToDeliver: number | null;
  daysOpen: number | null;
  isOverdue: boolean;
  profit: number;
}

export interface StockMovement {
  _id: string;
  date: string;
  type: "IN" | "OUT";
  reason: string;
  productId?: string;
  productCode: string;
  productName: string;
  qty: number;
  batchNo: string;
  mfgDate: string;
  expiryDate: string;
  costPerUnit: number;
  totalCost: number;
  supplierOrParty: string;
  notes: string;
  // Computed
  daysToExpiry: number | null;
  expiryAlert: "none" | "expiring_soon" | "expired";
}

export interface CashTransaction {
  _id: string;
  date: string;
  type: "IN" | "OUT";
  category: string;
  description: string;
  party: string;
  mode: string;
  referenceNo: string;
  amount: number;
  notes: string;
  sequence: number;
  // Computed
  cashIn: number;
  cashOut: number;
  balance: number;
}

export interface DailyReportRow {
  date: string;
  day: string;
  orders: number;
  units: number;
  orderValue: number;
  prepaidOrders: number;
  codOrders: number;
  deliveredThatDay: number;
  rtoThatDay: number;
  cancelled: number;
  cashIn: number;
  cashOut: number;
  netCash: number;
  isToday: boolean;
}

export interface DashboardData {
  todayStr: string;
  today: {
    orders: number;
    orderValue: number;
    delivered: number;
    cashIn: number;
    cashOut: number;
  };
  overall: {
    totalOrders: number;
    orderValueExclCancelled: number;
    delivered: number;
    pending: number;
    rto: number;
    cancelled: number;
    rtoPercent: number;
    avgOrderValue: number;
    unitsSold: number;
    profit: number;
    codAmountPending: number;
    overdueOrdersCount: number;
  };
  cashAndStock: {
    totalCashIn: number;
    totalCashOut: number;
    openingCashBalance: number;
    cashBalance: number;
    stockValueAtCost: number;
    lowOrOutOfStockCount: number;
  };
  orderStatusBreakdown: { status: OrderStatus; orders: number; orderValue: number }[];
  leadSourceBreakdown: {
    leadSource: string;
    orders: number;
    orderValue: number;
    delivered: number;
    rto: number;
    rtoPercent: number;
  }[];
  telecallerBreakdown: {
    telecaller: string;
    orders: number;
    orderValue: number;
    delivered: number;
  }[];
  stockStatusList: {
    _id: string;
    code: string;
    name: string;
    currentStock: number;
    availableToSell: number;
    stockStatus: "OK" | "LOW STOCK" | "OUT OF STOCK";
    reorderLevel: number;
  }[];
  cashCategoryBreakdown: {
    category: string;
    cashIn: number;
    cashOut: number;
    percentOfTotalOut: number;
  }[];
  monthWiseSummary: {
    month: string;
    monthKey: string;
    orders: number;
    units: number;
    orderValue: number;
    delivered: number;
    rto: number;
    rtoPercent: number;
    cashIn: number;
    cashOut: number;
    netCash: number;
  }[];
}

export interface BootstrapPayload {
  settings: Settings;
  products: Product[];
  orders: Order[];
  stockMovements: StockMovement[];
  cashTransactions: CashTransaction[];
  dashboard: DashboardData;
  dailyReport: DailyReportRow[];
}
