export type ViewKey = "home" | "groceries" | "expenses" | "notifications" | "settings";

export type ThemeMode = "light" | "dark" | "system";
export type MotionMode = "full" | "balanced" | "reduced" | "off";
export type AccessMode = "guest" | "cloud";
export type SyncStatus = "synced" | "syncing" | "offline" | "failed" | "local";
export type GroceryListType = "Monthly" | "Weekly" | "Festival" | "Custom";
export type GroceryUnit =
  | "Kilogram"
  | "Gram"
  | "Litre"
  | "Millilitre"
  | "Packet"
  | "Piece"
  | "Dozen"
  | "Bottle"
  | "Box"
  | "Custom";
export type Priority = "Low" | "Normal" | "High";
export type ExpenseCategoryKind = "grocery" | "expense";
export type ExpenseFrequency = "Monthly" | "Weekly" | "Quarterly" | "Yearly";
export type NotificationType = "bill" | "budget" | "sync" | "export" | "grocery" | "backup";
export type PlannedState = "Planned" | "Unplanned";

export interface Timestamped {
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile extends Timestamped {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  accessMode: AccessMode;
  lastSyncAt?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  accent: "forest" | "mint" | "gold" | "coral" | "citrus" | "violet" | "teal" | "rose" | "amber";
  backgroundStyle: "ivoryGlow" | "mintAurora" | "champagneRose" | "nightGarden" | "citrusFresh" | "softLavender" | "coolMist" | "roseMilk" | "cleanWhite" | "peachViolet";
  motion: MotionMode;
  currency: "INR";
  dateFormat: "dd MMM yyyy" | "yyyy-MM-dd";
  firstDayOfWeek: "Monday" | "Sunday";
  monthCycleStart: number;
  layoutDensity: "Comfortable" | "Compact";
  cardDensity: "Airy" | "Dense";
  defaultListNameFormat: "Month Grocery" | "Rasoi Month" | "Grocery Month Year";
  autoCarryForwardPreviousMonth: boolean;
  autoUpdateMasterFromPurchased: boolean;
  pdfExportStyle: "Compact" | "Detailed";
  exportIncludeNotes: boolean;
  exportIncludeCategory: boolean;
  exportIncludeActualTotal: boolean;
  monthlyReminderDay: number;
  pendingGroceryReminder: boolean;
  soundVolume: "Off" | "Low" | "Medium";
  chartAnimation: boolean;
  cursorEffects: boolean;
  parallax: boolean;
  floatingBackground: boolean;
  soundEffects: boolean;
}

export interface Category {
  id: string;
  type: ExpenseCategoryKind;
  name: string;
  icon: string;
  color: string;
  archived: boolean;
  displayOrder: number;
}

export interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
  default: boolean;
  displayOrder: number;
}

export interface GroceryList extends Timestamped {
  id: string;
  userId?: string;
  title: string;
  listType: GroceryListType;
  monthKey: string;
  archived: boolean;
}

export interface GroceryItem extends Timestamped {
  id: string;
  listId: string;
  name: string;
  categoryId: string;
  icon: string;
  quantity: number;
  unit: GroceryUnit;
  pricePerUnit: number;
  actualPricePerUnit: number;
  purchased: boolean;
  priority: Priority;
  notes: string;
  favorite: boolean;
}

export interface MasterGroceryItem extends Timestamped {
  id: string;
  name: string;
  categoryId: string;
  icon: string;
  defaultQuantity: number;
  defaultUnit: GroceryUnit;
  defaultPricePerUnit: number;
  defaultActualPricePerUnit: number;
  priority: Priority;
  notes: string;
  favorite: boolean;
  active: boolean;
  displayOrder: number;
  usageCount: number;
  lastUsedMonthKey?: string;
}

export interface MasterGroceryList extends Timestamped {
  id: string;
  title: string;
  itemIds: string[];
  active: boolean;
  displayOrder: number;
  usageCount: number;
  lastUsedMonthKey?: string;
}

export interface Expense extends Timestamped {
  id: string;
  userId?: string;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethodId: string;
  date: string;
  paid: boolean;
  recurring: boolean;
  recurringRule?: ExpenseFrequency;
  receiptName?: string;
  receiptDataUrl?: string;
  notes: string;
  source: "Manual" | "Grocery completion" | "Recurring bill";
  plannedState: PlannedState;
}

export interface MonthlyBudget extends Timestamped {
  id: string;
  monthKey: string;
  totalBudget: number;
  categoryBudgets: Record<string, number>;
}

export interface RecurringBill extends Timestamped {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  frequency: ExpenseFrequency;
  dueDay: number;
  reminder: boolean;
  paid: boolean;
  active: boolean;
  lastGeneratedAt?: string;
}

export interface AppNotification extends Timestamped {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
}

export interface SyncQueueItem extends Timestamped {
  id: string;
  operation: "create" | "update" | "delete";
  entity: "groceryList" | "groceryItem" | "masterGroceryItem" | "masterGroceryList" | "expense" | "budget" | "bill" | "category" | "paymentMethod";
  entityId: string;
}

export interface AppData {
  schemaVersion: 1;
  profile: UserProfile;
  settings: AppSettings;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  groceryLists: GroceryList[];
  groceryItems: GroceryItem[];
  masterGroceryItems: MasterGroceryItem[];
  masterGroceryLists: MasterGroceryList[];
  expenses: Expense[];
  budgets: MonthlyBudget[];
  recurringBills: RecurringBill[];
  notifications: AppNotification[];
  syncQueue: SyncQueueItem[];
}

export interface GroceryListSummary {
  totalItems: number;
  purchasedItems: number;
  pendingItems: number;
  estimatedTotal: number;
  actualTotal: number;
  purchasedAmount: number;
  actualPurchasedAmount: number;
  pendingAmount: number;
}

export interface MonthlySummary {
  monthKey: string;
  budget: number;
  spent: number;
  grocerySpent: number;
  remaining: number;
  savingsPercent: number;
  unpaidBills: number;
  pendingGroceryItems: number;
}

export interface ExportOptions {
  reportType: "grocery" | "expense" | "workbook";
  monthKey: string;
  groceryListId?: string;
  includePurchased: boolean;
  includePending: boolean;
  includePrices: boolean;
  includeNotes: boolean;
  includeBranding: boolean;
  includeCategoryTotals: boolean;
}

export interface CloudAuthResult {
  uid: string;
  name: string;
  email?: string;
  avatarUrl?: string;
}
