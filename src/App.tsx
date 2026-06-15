import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Cloud,
  Download,
  FileSpreadsheet,
  FileText,
  LogOut,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { BrandMark } from "./components/BrandMark";
import { DonutChart } from "./components/Charts";
import { EmptyState } from "./components/EmptyState";
import { AppIcon } from "./components/Icon";
import { Modal } from "./components/Modal";
import rasoiKitchenFlow from "./assets/rasoi-kitchen-flow-optimized.jpg";
import { defaultCategories, defaultMasterGroceryItems, defaultMasterGroceryLists, defaultPaymentMethods, defaultSettings, expenseFrequencies, groceryUnits } from "./data/defaults";
import { createStarterData } from "./data/seed";
import {
  clearLocalData,
  downloadJsonBackup,
  loadLocalData,
  parseBackupFile,
  saveLocalData,
} from "./services/localRepository";
import type {
  AppData,
  AppNotification,
  Category,
  CloudAuthResult,
  Expense,
  ExpenseFrequency,
  ExportOptions,
  GroceryItem,
  GroceryList,
  GroceryListType,
  GroceryUnit,
  MasterGroceryItem,
  MasterGroceryList,
  MonthlyBudget,
  Priority,
  RecurringBill,
  SyncStatus,
  ViewKey,
} from "./types";
import {
  activeListForMonth,
  categoryById,
  groceryListSummary,
  itemActualTotal,
  itemTotal,
  listItems,
  mergeAppData,
} from "./utils/calculations";
import { clamp, dateInputValue, formatCurrency, formatDate, getMonthKey, monthLabel, titleCase } from "./utils/format";
import { createId, nowIso } from "./utils/ids";

type QuickMode = "grocery" | "expense" | "list" | "budget" | "bill";
type GroceryTab = "builder" | "master" | "categories";
type AuthMode = "login" | "signup" | "forgot";
type ToastTone = "good" | "warning" | "danger" | "info";
type CategoryInput = Pick<Category, "name" | "type" | "icon" | "color">;
type AddGroceryItemInput = {
  listId: string;
  name: string;
  categoryId: string;
  icon: string;
  quantity: number;
  unit: GroceryUnit;
  pricePerUnit: number;
  actualPricePerUnit: number;
  priority: Priority;
  notes: string;
  favorite: boolean;
  saveToMaster?: boolean;
};
type MasterGroceryItemInput = {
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
};
type CategoryGroupedItem = {
  id: string;
  name: string;
  categoryId: string;
};

interface GroceryCategoryGroup<T extends CategoryGroupedItem> {
  key: string;
  category?: Category;
  items: T[];
}

interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
}

interface Confirmation {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: "danger" | "warning" | "good";
  onConfirm: () => void;
}

interface PendingCloud {
  user: CloudAuthResult;
  cloudData: AppData | null;
}

const navItems: { key: ViewKey; label: string; icon: string }[] = [
  { key: "home", label: "Home", icon: "LayoutDashboard" },
  { key: "groceries", label: "Grocery", icon: "ShoppingBasket" },
  { key: "expenses", label: "Expenses", icon: "ReceiptIndianRupee" },
  { key: "notifications", label: "Alerts", icon: "Bell" },
  { key: "settings", label: "Settings", icon: "Settings" },
];

const groceryIconOptions = [
  "ShoppingBasket",
  "Wheat",
  "Bean",
  "Milk",
  "GlassWater",
  "Leaf",
  "Sprout",
  "Vegan",
  "Salad",
  "Carrot",
  "Apple",
  "Banana",
  "Cherry",
  "Citrus",
  "Egg",
  "EggFried",
  "Fish",
  "Beef",
  "Drumstick",
  "Soup",
  "CookingPot",
  "Utensils",
  "Pizza",
  "Popcorn",
  "IceCreamBowl",
  "Coffee",
  "CupSoda",
  "Cookie",
  "Candy",
  "Nut",
  "Package",
  "PackageOpen",
  "Sparkles",
  "SprayCan",
  "Heart",
  "ShoppingBag",
  "Droplets",
  "Flame",
  "Circle",
] as const;

const premiumGroceryIconColors: Record<string, string> = {
  "cat-grocery": "#EC6530",
  "cat-grains": "#D39125",
  "cat-dairy": "#4CA8F8",
  "cat-produce": "#06D001",
  "cat-cleaning": "#42C7E8",
  "cat-personal": "#FA5C5C",
};

const quickCategoryColors = ["#EC6530", "#06D001", "#FA5C5C", "#4CA8F8", "#D39125", "#42C7E8", "#8D78C9", "#DD76A5"];

const groceryIconGlyphs: Record<string, string> = {
  Apple: "🍎",
  Banana: "🍌",
  Bean: "🫘",
  Beef: "🥩",
  Candy: "🍬",
  Carrot: "🥕",
  Cherry: "🍓",
  Citrus: "🍋",
  Coffee: "☕",
  Cookie: "🍪",
  CookingPot: "🍲",
  CupSoda: "🫖",
  Droplets: "🫗",
  Drumstick: "🍗",
  Egg: "🥚",
  EggFried: "🍳",
  Fish: "🐟",
  Flame: "🔥",
  GlassWater: "🥛",
  Heart: "🧴",
  IceCreamBowl: "🍨",
  Leaf: "🥦",
  Milk: "🥛",
  Nut: "🥜",
  Package: "📦",
  PackageOpen: "🧂",
  Pizza: "🍕",
  Popcorn: "🍿",
  Salad: "🥗",
  Sandwich: "🥪",
  ShoppingBag: "🛍️",
  ShoppingBasket: "✨",
  Soup: "🥣",
  Sparkles: "✨",
  SprayCan: "🧽",
  Sprout: "🌱",
  Utensils: "🍽️",
  Vegan: "🥬",
  Wheat: "🌾",
};

const groceryItemIconRules: { keys: string[]; icon: string }[] = [
  { keys: ["apple"], icon: "Apple" },
  { keys: ["banana"], icon: "Banana" },
  { keys: ["lemon", "citrus"], icon: "Citrus" },
  { keys: ["cherry"], icon: "Cherry" },
  { keys: ["rice", "atta", "flour", "wheat", "poha", "suji", "besan"], icon: "Wheat" },
  { keys: ["dal", "rajma", "chole", "bean", "cumin", "jeera"], icon: "Bean" },
  { keys: ["milk", "curd", "paneer", "butter", "ghee", "cheese"], icon: "Milk" },
  { keys: ["egg"], icon: "Egg" },
  { keys: ["fish"], icon: "Fish" },
  { keys: ["chicken", "meat"], icon: "Drumstick" },
  { keys: ["mutton", "beef"], icon: "Beef" },
  { keys: ["potato", "onion", "tomato", "garlic", "ginger", "chilli", "vegetable"], icon: "Carrot" },
  { keys: ["spinach", "coriander", "leaf"], icon: "Leaf" },
  { keys: ["salad"], icon: "Salad" },
  { keys: ["oil", "mustard", "ghee"], icon: "Droplets" },
  { keys: ["tea"], icon: "CupSoda" },
  { keys: ["coffee"], icon: "Coffee" },
  { keys: ["sugar", "jaggery", "candy"], icon: "Candy" },
  { keys: ["salt", "masala", "turmeric", "powder"], icon: "PackageOpen" },
  { keys: ["dry fruit", "almond", "cashew", "nut"], icon: "Nut" },
  { keys: ["dishwash", "detergent", "cleaner", "phenyl", "toilet", "scrub"], icon: "SprayCan" },
  { keys: ["garbage", "bag"], icon: "Package" },
  { keys: ["shampoo", "soap", "toothpaste", "toothbrush", "handwash", "hair oil", "sanitary"], icon: "Sparkles" },
  { keys: ["bread", "sandwich"], icon: "Sandwich" },
  { keys: ["soup"], icon: "Soup" },
  { keys: ["pizza"], icon: "Pizza" },
  { keys: ["popcorn"], icon: "Popcorn" },
  { keys: ["ice cream"], icon: "IceCreamBowl" },
  { keys: ["cookie", "biscuit"], icon: "Cookie" },
];

function groceryIconOptionsWithCurrent(current: string) {
  return groceryIconOptions.includes(current as (typeof groceryIconOptions)[number]) ? groceryIconOptions : ([current, ...groceryIconOptions] as const);
}

function iconForCategory(categories: Category[], categoryId: string) {
  return categories.find((category) => category.id === categoryId)?.icon ?? "ShoppingBasket";
}

function groceryIconForName(name: string, categoryId: string, categories: Category[]) {
  const normalized = name.toLowerCase();
  const rule = groceryItemIconRules.find((entry) => entry.keys.some((key) => normalized.includes(key)));
  return rule?.icon ?? iconForCategory(categories, categoryId);
}

function normalizeGroceryIcon(name: string | undefined, categoryId: string, icon: string | undefined, categories: Category[]) {
  const categoryIcon = iconForCategory(categories, categoryId);
  const namedIcon = groceryIconForName(name || "", categoryId, categories);
  return !icon || icon === categoryIcon ? namedIcon : icon;
}

function premiumCategoryColor(category?: Category) {
  if (!category) return "#EC6530";
  return premiumGroceryIconColors[category.id] ?? category.color ?? "#EC6530";
}

function itemNameKey(name: string) {
  return name.trim().toLowerCase();
}

function compareCategoryThenName<T extends CategoryGroupedItem>(a: T, b: T, categories: Category[]) {
  const aCategory = categoryById(categories, a.categoryId);
  const bCategory = categoryById(categories, b.categoryId);
  return (
    (aCategory?.displayOrder ?? 9999) - (bCategory?.displayOrder ?? 9999) ||
    (aCategory?.name ?? "Other").localeCompare(bCategory?.name ?? "Other") ||
    a.name.localeCompare(b.name)
  );
}

function groupItemsByGroceryCategory<T extends CategoryGroupedItem>(
  items: T[],
  categories: Category[],
  itemSorter?: (a: T, b: T) => number,
): GroceryCategoryGroup<T>[] {
  const categoryMap = new Map(categories.map((category) => [category.id, category]));
  const groups = new Map<string, GroceryCategoryGroup<T>>();
  items.forEach((item) => {
    const category = categoryMap.get(item.categoryId);
    const key = category?.id ?? `other-${item.categoryId || "unknown"}`;
    const group = groups.get(key) ?? { key, category, items: [] };
    group.items.push(item);
    groups.set(key, group);
  });
  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      items: [...group.items].sort(itemSorter ?? ((a, b) => a.name.localeCompare(b.name))),
    }))
    .sort((a, b) => (
      (a.category?.displayOrder ?? 9999) - (b.category?.displayOrder ?? 9999) ||
      (a.category?.name ?? "Other").localeCompare(b.category?.name ?? "Other")
    ));
}

function groceryGlyphForIcon(name: string) {
  return groceryIconGlyphs[name] ?? groceryIconGlyphs.ShoppingBasket;
}

function GroceryIconBadge({
  name,
  color,
  size = "md",
}: {
  name: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  return (
    <span className={`grocery-icon-badge grocery-icon-badge--${size}`} style={{ "--badge-color": color ?? "#EC6530" } as CSSProperties} aria-hidden="true">
      <span className="grocery-icon-glyph">{groceryGlyphForIcon(name)}</span>
    </span>
  );
}

function valueOf(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

function numberOf(form: FormData, key: string, fallback = 0) {
  const value = Number(form.get(key));
  return Number.isFinite(value) ? value : fallback;
}

function safePercent(actual: number, total: number) {
  return total > 0 ? clamp((actual / total) * 100) : 0;
}

function defaultGroceryListTitle(format: AppData["settings"]["defaultListNameFormat"], monthKey: string) {
  const label = monthLabel(monthKey);
  if (format === "Rasoi Month") return `Rasoi ${label}`;
  if (format === "Grocery Month Year") return `Grocery ${label}`;
  return `${label} Grocery`;
}

interface GroceryMonthRecord {
  monthKey: string;
  firstListId?: string;
  lists: number;
  totalItems: number;
  purchasedItems: number;
  pendingItems: number;
  estimatedTotal: number;
  actualTotal: number;
  purchasedAmount: number;
  pendingAmount: number;
}

interface GroceryCategoryRecord {
  category: Category;
  totalItems: number;
  purchasedItems: number;
  estimatedTotal: number;
  purchasedAmount: number;
  pendingAmount: number;
  percent: number;
}

function groceryItemsForMonth(data: AppData, monthKey: string) {
  const listIds = new Set(data.groceryLists.filter((list) => !list.archived && list.monthKey === monthKey).map((list) => list.id));
  return data.groceryItems.filter((item) => listIds.has(item.listId));
}

function groceryMonthRecords(data: AppData) {
  const records = new Map<string, GroceryMonthRecord>();
  data.groceryLists
    .filter((list) => !list.archived)
    .forEach((list) => {
      const items = listItems(data, list.id);
      const summary = groceryListSummary(items);
      const record = records.get(list.monthKey) ?? {
        monthKey: list.monthKey,
        firstListId: list.id,
        lists: 0,
        totalItems: 0,
        purchasedItems: 0,
        pendingItems: 0,
        estimatedTotal: 0,
        actualTotal: 0,
        purchasedAmount: 0,
        pendingAmount: 0,
      };
      record.firstListId ??= list.id;
      record.lists += 1;
      record.totalItems += summary.totalItems;
      record.purchasedItems += summary.purchasedItems;
      record.pendingItems += summary.pendingItems;
      record.estimatedTotal += summary.estimatedTotal;
      record.actualTotal += summary.actualTotal;
      record.purchasedAmount += summary.actualPurchasedAmount;
      record.pendingAmount += summary.pendingAmount;
      records.set(list.monthKey, record);
    });
  return Array.from(records.values()).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

function groceryRecordForMonth(data: AppData, monthKey: string): GroceryMonthRecord {
  return groceryMonthRecords(data).find((record) => record.monthKey === monthKey) ?? {
    monthKey,
    lists: 0,
    totalItems: 0,
    purchasedItems: 0,
    pendingItems: 0,
    estimatedTotal: 0,
    actualTotal: 0,
    purchasedAmount: 0,
    pendingAmount: 0,
  };
}

function groceryCategoryRecords(data: AppData, monthKey: string) {
  const monthItems = groceryItemsForMonth(data, monthKey);
  const totalPurchased = monthItems.filter((item) => item.purchased).reduce((total, item) => total + itemActualTotal(item), 0);
  return data.categories
    .filter((category) => category.type === "grocery" && !category.archived)
    .map<GroceryCategoryRecord>((category) => {
      const items = monthItems.filter((item) => item.categoryId === category.id);
      const purchasedItems = items.filter((item) => item.purchased);
      const purchasedAmount = purchasedItems.reduce((total, item) => total + itemActualTotal(item), 0);
      const estimatedTotal = items.reduce((total, item) => total + itemTotal(item), 0);
      const pendingAmount = items.filter((item) => !item.purchased).reduce((total, item) => total + itemTotal(item), 0);
      return {
        category,
        totalItems: items.length,
        purchasedItems: purchasedItems.length,
        estimatedTotal,
        purchasedAmount,
        pendingAmount,
        percent: Math.round(safePercent(purchasedAmount, totalPurchased)),
      };
    })
    .filter((row) => row.totalItems > 0 || row.purchasedAmount > 0 || row.estimatedTotal > 0)
    .sort((a, b) => b.purchasedAmount - a.purchasedAmount || b.estimatedTotal - a.estimatedTotal);
}

function isCloudConfigured() {
  return [
    import.meta.env.VITE_FIREBASE_API_KEY,
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    import.meta.env.VITE_FIREBASE_APP_ID,
  ].every((value) => typeof value === "string" && value.trim().length > 0);
}

function normalizeData(snapshot: AppData): AppData {
  const categories = (snapshot.categories?.length ? snapshot.categories : defaultCategories).map((category) => ({
    ...category,
    color: normalizedCategoryColor(category),
  }));
  const masterGroceryItems = masterItemsWithDefaults(snapshot.masterGroceryItems, categories);
  return {
    ...snapshot,
    settings: settingsWithDefaults(snapshot.settings),
    categories,
    paymentMethods: snapshot.paymentMethods?.length ? snapshot.paymentMethods : defaultPaymentMethods,
    groceryLists: snapshot.groceryLists ?? [],
    groceryItems: (snapshot.groceryItems ?? []).map((item) => normalizeGroceryItem(item, categories)),
    masterGroceryItems,
    masterGroceryLists: masterListsWithDefaults(snapshot.masterGroceryLists, masterGroceryItems),
    expenses: snapshot.expenses ?? [],
    budgets: snapshot.budgets ?? [],
    recurringBills: snapshot.recurringBills ?? [],
    notifications: snapshot.notifications ?? [],
    syncQueue: snapshot.syncQueue ?? [],
  };
}

function normalizedCategoryColor(category: Category) {
  const defaults = defaultCategories.find((entry) => entry.id === category.id);
  const legacyColors = new Set([
    "#2f6f59",
    "#06d001",
    "#b98a34",
    "#5f8fb6",
    "#4f9a64",
    "#7a8f98",
    "#b96d73",
  ]);
  return defaults && legacyColors.has(category.color?.toLowerCase()) ? defaults.color : category.color;
}

function normalizeGroceryItem(item: Partial<GroceryItem>, categories: Category[]): GroceryItem {
  const timestamp = nowIso();
  return {
    id: item.id || createId("item"),
    listId: item.listId || "",
    name: item.name || "Grocery Item",
    categoryId: item.categoryId || "cat-grocery",
    icon: normalizeGroceryIcon(item.name, item.categoryId || "cat-grocery", item.icon, categories),
    quantity: Math.max(0.01, Number(item.quantity ?? 1)),
    unit: (item.unit || "Packet") as GroceryUnit,
    pricePerUnit: Math.max(0, Number(item.pricePerUnit ?? 0)),
    actualPricePerUnit: Math.max(0, Number(item.actualPricePerUnit ?? item.pricePerUnit ?? 0)),
    purchased: Boolean(item.purchased),
    priority: (item.priority || "Normal") as Priority,
    notes: item.notes ?? "",
    favorite: Boolean(item.favorite),
    createdAt: item.createdAt || timestamp,
    updatedAt: item.updatedAt || timestamp,
  };
}

function makeDefaultMasterItems(categories = defaultCategories): MasterGroceryItem[] {
  const timestamp = nowIso();
  return defaultMasterGroceryItems.map((item) => ({
    ...item,
    icon: normalizeGroceryIcon(item.name, item.categoryId, item.icon, categories),
    defaultActualPricePerUnit: item.defaultActualPricePerUnit ?? item.defaultPricePerUnit,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}

function makeDefaultMasterLists(): MasterGroceryList[] {
  const timestamp = nowIso();
  return defaultMasterGroceryLists.map((list) => ({
    ...list,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}

function normalizeMasterItem(item: Partial<MasterGroceryItem>, index: number, categories: Category[]): MasterGroceryItem {
  const fallback = defaultMasterGroceryItems[index % defaultMasterGroceryItems.length];
  const timestamp = nowIso();
  return {
    id: item.id || createId("master"),
    name: item.name || fallback?.name || "Grocery Item",
    categoryId: item.categoryId || fallback?.categoryId || "cat-grocery",
    icon: normalizeGroceryIcon(item.name || fallback?.name, item.categoryId || fallback?.categoryId || "cat-grocery", item.icon || fallback?.icon, categories),
    defaultQuantity: Math.max(0.01, Number(item.defaultQuantity ?? fallback?.defaultQuantity ?? 1)),
    defaultUnit: (item.defaultUnit || fallback?.defaultUnit || "Packet") as GroceryUnit,
    defaultPricePerUnit: Math.max(0, Number(item.defaultPricePerUnit ?? fallback?.defaultPricePerUnit ?? 0)),
    defaultActualPricePerUnit: Math.max(
      0,
      Number(item.defaultActualPricePerUnit ?? item.defaultPricePerUnit ?? fallback?.defaultActualPricePerUnit ?? fallback?.defaultPricePerUnit ?? 0),
    ),
    priority: (item.priority || fallback?.priority || "Normal") as Priority,
    notes: item.notes ?? "",
    favorite: Boolean(item.favorite),
    active: item.active ?? true,
    displayOrder: Number(item.displayOrder ?? index + 1),
    usageCount: Math.max(0, Number(item.usageCount ?? 0)),
    lastUsedMonthKey: item.lastUsedMonthKey,
    createdAt: item.createdAt || timestamp,
    updatedAt: item.updatedAt || timestamp,
  };
}

function masterItemsWithDefaults(items?: Partial<MasterGroceryItem>[], categories = defaultCategories): MasterGroceryItem[] {
  const normalized = (items?.length ? items : makeDefaultMasterItems(categories)).map((item, index) => normalizeMasterItem(item, index, categories));
  const existingNames = new Set(normalized.map((item) => item.name.trim().toLowerCase()));
  const timestamp = nowIso();
  const missingDefaults = defaultMasterGroceryItems
    .filter((item) => !existingNames.has(item.name.trim().toLowerCase()))
    .map((item) => ({
      ...item,
      icon: normalizeGroceryIcon(item.name, item.categoryId, item.icon, categories),
      defaultActualPricePerUnit: item.defaultActualPricePerUnit ?? item.defaultPricePerUnit,
      createdAt: timestamp,
      updatedAt: timestamp,
    }));
  return [...normalized, ...missingDefaults].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
}

function normalizeMasterList(item: Partial<MasterGroceryList>, index: number, allowedItemIds: Set<string>): MasterGroceryList {
  const fallback = defaultMasterGroceryLists[index % defaultMasterGroceryLists.length];
  const timestamp = nowIso();
  const itemIds = (item.itemIds?.length ? item.itemIds : fallback?.itemIds ?? []).filter((id) => allowedItemIds.has(id));
  return {
    id: item.id || createId("master-list"),
    title: item.title || fallback?.title || "Master Grocery List",
    itemIds,
    active: item.active ?? true,
    displayOrder: Number(item.displayOrder ?? index + 1),
    usageCount: Math.max(0, Number(item.usageCount ?? 0)),
    lastUsedMonthKey: item.lastUsedMonthKey,
    createdAt: item.createdAt || timestamp,
    updatedAt: item.updatedAt || timestamp,
  };
}

function masterListsWithDefaults(items: Partial<MasterGroceryList>[] | undefined, masterItems: MasterGroceryItem[]): MasterGroceryList[] {
  const allowedItemIds = new Set(masterItems.map((item) => item.id));
  const normalized = (items?.length ? items : makeDefaultMasterLists()).map((item, index) => normalizeMasterList(item, index, allowedItemIds));
  const existingTitles = new Set(normalized.map((item) => item.title.trim().toLowerCase()));
  const timestamp = nowIso();
  const missingDefaults = defaultMasterGroceryLists
    .filter((item) => !existingTitles.has(item.title.trim().toLowerCase()))
    .map((item) => ({
      ...item,
      itemIds: item.itemIds.filter((id) => allowedItemIds.has(id)),
      createdAt: timestamp,
      updatedAt: timestamp,
    }));
  return [...normalized, ...missingDefaults].sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
}

function settingsWithDefaults(settings?: Partial<AppData["settings"]>): AppData["settings"] {
  const accent = settings?.accent;
  const backgroundStyle = settings?.backgroundStyle;
  return {
    ...defaultSettings,
    ...(settings ?? {}),
    ...(accent ? { accent } : {}),
    ...(backgroundStyle ? { backgroundStyle } : {}),
  };
}

function hasCompleteSettings(settings?: Partial<AppData["settings"]>) {
  if (!settings) return false;
  return (Object.keys(defaultSettings) as Array<keyof AppData["settings"]>).every((key) => settings[key] !== undefined);
}

function resolveTheme(settings: AppData["settings"]) {
  const safeSettings = settingsWithDefaults(settings);
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  return safeSettings.theme === "system" ? (prefersDark ? "dark" : "light") : safeSettings.theme;
}

function applyVisualSettings(settings: AppData["settings"]) {
  if (typeof document === "undefined") return;
  const safeSettings = settingsWithDefaults(settings);
  document.documentElement.dataset.theme = resolveTheme(safeSettings);
  document.documentElement.dataset.themeChoice = safeSettings.theme;
  document.documentElement.dataset.motion = safeSettings.motion;
  document.documentElement.dataset.accent = safeSettings.accent;
  document.documentElement.dataset.background = safeSettings.backgroundStyle;
  document.documentElement.dataset.density = safeSettings.layoutDensity.toLowerCase();
  document.documentElement.dataset.cardDensity = safeSettings.cardDensity.toLowerCase();
  document.documentElement.dataset.chartAnimation = String(safeSettings.chartAnimation);
  document.documentElement.dataset.parallax = String(safeSettings.parallax);
  document.documentElement.dataset.floatingBackground = String(safeSettings.floatingBackground);
  document.documentElement.dataset.cursorEffects = String(safeSettings.cursorEffects);
}

function sortByUpdated<T extends { updatedAt: string }>(items: T[]) {
  return [...items].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

function shiftMonthKey(monthKey: string, offset: number) {
  const [year = new Date().getFullYear(), month = new Date().getMonth() + 1] = monthKey.split("-").map(Number);
  return getMonthKey(new Date(year, month - 1 + offset, 1));
}

function withUpdated<T extends { updatedAt: string }>(item: T, patch: Partial<T>) {
  return { ...item, ...patch, updatedAt: nowIso() };
}

function App() {
  const [data, setData] = useState<AppData>(() => normalizeData(createStarterData()));
  const [booting, setBooting] = useState(true);
  const [needsWelcome, setNeedsWelcome] = useState(true);
  const [view, setView] = useState<ViewKey>("home");
  const [monthKey, setMonthKey] = useState(getMonthKey());
  const [quickMode, setQuickMode] = useState<QuickMode | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportDone, setExportDone] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [pendingCloud, setPendingCloud] = useState<PendingCloud | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<Expense | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const saveTimer = useRef<number | null>(null);
  const googleRedirectChecked = useRef(false);

  const showToast = useCallback((message: string, tone: ToastTone = "info") => {
    const id = createId("toast");
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  }, []);

  const commit = useCallback((updater: (current: AppData) => AppData) => {
    setData((current) => updater(current));
  }, []);

  useEffect(() => {
    let alive = true;
    loadLocalData()
      .then((snapshot) => {
        if (!alive) return;
        if (snapshot) {
          const normalized = normalizeData(snapshot);
          setData(normalized);
          applyVisualSettings(normalized.settings);
          setSyncStatus(normalized.profile.accessMode === "cloud" ? "synced" : "local");
        }
      })
      .catch((error) => showToast(error instanceof Error ? error.message : "Local data could not be loaded.", "danger"))
      .finally(() => {
        if (alive) setBooting(false);
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  useEffect(() => {
    if (booting || needsWelcome) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveLocalData(data).catch((error) => {
        showToast(error instanceof Error ? error.message : "Local changes could not be saved.", "danger");
      });
    }, 300);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [data, booting, needsWelcome, showToast]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!online) setSyncStatus("offline");
    else if (data.profile.accessMode === "guest") setSyncStatus("local");
  }, [online, data.profile.accessMode]);

  useEffect(() => {
    if (hasCompleteSettings(data.settings) && data.categories?.length && data.paymentMethods?.length) return;
    setData((current) => normalizeData(current));
  }, [data.settings, data.categories?.length, data.paymentMethods?.length]);

  useEffect(() => {
    const applyHash = () => {
      const key = window.location.hash.replace("#/", "") as ViewKey;
      if (navItems.some((item) => item.key === key)) {
        setView(key);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  useEffect(() => {
    const resolveTheme = () => {
      applyVisualSettings(data.settings);
    };
    resolveTheme();
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    media?.addEventListener("change", resolveTheme);
    return () => media?.removeEventListener("change", resolveTheme);
  }, [data.settings]);

  useEffect(() => {
    if (booting || !isCloudConfigured() || googleRedirectChecked.current) return;
    googleRedirectChecked.current = true;
    import("./services/firebase")
      .then(async (firebase) => {
        const user = await firebase.consumeGoogleRedirect();
        if (!user) return;
        await activateCloudOnlySession(firebase, user);
      })
      .catch((error) => {
        setSyncStatus("failed");
        showToast(error instanceof Error ? error.message : "Google sign-in failed.", "danger");
      });
  }, [booting, showToast]);

  const activeList = useMemo(() => activeListForMonth(data.groceryLists, monthKey), [data.groceryLists, monthKey]);

  useEffect(() => {
    if (booting || needsWelcome) return;
    const safeSettings = settingsWithDefaults(data.settings);
    if (!safeSettings.pendingGroceryReminder) return;
    const today = new Date();
    if (getMonthKey(today) !== monthKey || today.getDate() < safeSettings.monthlyReminderDay) return;
    const pendingCount = activeList ? listItems(data, activeList.id).filter((item) => !item.purchased).length : 0;
    if (pendingCount <= 0) return;
    const title = `${monthLabel(monthKey)} grocery pending`;
    if (data.notifications.some((notification) => notification.type === "grocery" && notification.title === title)) return;
    addNotification(
      "grocery",
      title,
      `${pendingCount} grocery item${pendingCount === 1 ? "" : "s"} still need purchase review this month.`,
    );
  }, [activeList, booting, data, monthKey, needsWelcome]);
  const unreadCount = data.notifications.filter((notification) => !notification.read).length;
  const cloudReady = isCloudConfigured();
  const visualSettings = settingsWithDefaults(data.settings);

  function navigate(key: ViewKey) {
    window.location.hash = `/${key}`;
    setView(key);
  }

  function enterGuest() {
    const localData: AppData = {
      ...data,
      profile: {
        ...data.profile,
        accessMode: "guest",
        email: undefined,
        avatarUrl: undefined,
        updatedAt: nowIso(),
      },
      syncQueue: [],
    };
    setData(localData);
    setNeedsWelcome(false);
    setSyncStatus("local");
    saveLocalData(localData).catch((error) => showToast(error instanceof Error ? error.message : "Guest workspace could not be saved.", "danger"));
  }

  function withCloudProfile(snapshot: AppData, user: CloudAuthResult): AppData {
    const timestamp = nowIso();
    return normalizeData({
      ...snapshot,
      profile: {
        ...snapshot.profile,
        id: user.uid,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        accessMode: "cloud",
        createdAt: snapshot.profile.createdAt || timestamp,
        updatedAt: timestamp,
        lastSyncAt: timestamp,
      },
      syncQueue: [],
    });
  }

  async function activateCloudOnlySession(firebase: typeof import("./services/firebase"), user: CloudAuthResult) {
    setSyncStatus("syncing");
    const starterCloudData = normalizeData(createStarterData());
    const cloudData = await firebase.pullAppDataFromCloud(user.uid, starterCloudData);
    const nextData = withCloudProfile(cloudData ?? starterCloudData, user);
    setPendingCloud(null);
    setAuthMode(null);
    setData(nextData);
    await firebase.pushAppDataToCloud(user.uid, nextData);
    await saveLocalData(nextData);
    setNeedsWelcome(false);
    setSyncStatus("synced");
    showToast(cloudData ? "Cloud workspace loaded." : "Fresh cloud workspace created.", "good");
  }

  function openQuick(mode: QuickMode) {
    setQuickMode(mode);
  }

  function addNotification(type: AppNotification["type"], title: string, message: string) {
    commit((current) => ({
      ...current,
      notifications: [
        {
          id: createId("notification"),
          type,
          title,
          message,
          read: false,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        },
        ...current.notifications,
      ],
    }));
  }

  function addSyncQueue(
    current: AppData,
    operation: "create" | "update" | "delete",
    entity: AppData["syncQueue"][number]["entity"],
    entityId: string,
  ) {
    return enqueueSync(current, current.syncQueue, operation, entity, entityId);
  }

  function enqueueSync(
    current: AppData,
    queue: AppData["syncQueue"],
    operation: "create" | "update" | "delete",
    entity: AppData["syncQueue"][number]["entity"],
    entityId: string,
  ) {
    if (current.profile.accessMode !== "cloud") return queue;
    return [
      {
        id: createId("sync"),
        operation,
        entity,
        entityId,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
      ...queue,
    ];
  }

  function createList(title: string, listType: GroceryListType) {
    if (!title.trim()) {
      showToast("List name is required.", "warning");
      return;
    }
    commit((current) => {
      const timestamp = nowIso();
      const list: GroceryList = {
        id: createId("list"),
        userId: current.profile.id,
        title: title.trim(),
        listType,
        monthKey,
        archived: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      const sourceMonthKey = shiftMonthKey(monthKey, -1);
      const sourceList =
        current.settings.autoCarryForwardPreviousMonth && listType === "Monthly"
          ? sortByUpdated(current.groceryLists.filter((entry) => !entry.archived && entry.monthKey === sourceMonthKey))[0]
          : undefined;
      const carriedItems: GroceryItem[] = sourceList
        ? current.groceryItems
            .filter((item) => item.listId === sourceList.id)
            .map((item) => ({
              ...item,
              id: createId("item"),
              listId: list.id,
              purchased: false,
              createdAt: timestamp,
              updatedAt: timestamp,
            }))
        : [];
      let syncQueue = addSyncQueue(current, "create", "groceryList", list.id);
      carriedItems.forEach((item) => {
        syncQueue = enqueueSync(current, syncQueue, "create", "groceryItem", item.id);
      });
      return {
        ...current,
        groceryLists: [list, ...current.groceryLists],
        groceryItems: [...carriedItems, ...current.groceryItems],
        syncQueue,
      };
    });
    showToast("Grocery list created.", "good");
  }

  function updateList(id: string, patch: Partial<GroceryList>) {
    commit((current) => ({
      ...current,
      groceryLists: current.groceryLists.map((list) => (list.id === id ? withUpdated(list, patch) : list)),
      syncQueue: addSyncQueue(current, "update", "groceryList", id),
    }));
  }

  function deleteList(id: string) {
    setConfirmation({
      title: "Delete grocery list",
      message: "The list and its items will be removed from the local workspace and queued for cloud sync.",
      confirmLabel: "Delete list",
      tone: "danger",
      onConfirm: () => {
        commit((current) => ({
          ...current,
          groceryLists: current.groceryLists.filter((list) => list.id !== id),
          groceryItems: current.groceryItems.filter((item) => item.listId !== id),
          syncQueue: addSyncQueue(current, "delete", "groceryList", id),
        }));
        setConfirmation(null);
        showToast("Grocery list deleted.", "good");
      },
    });
  }

  function duplicateList(id: string) {
    commit((current) => {
      const source = current.groceryLists.find((list) => list.id === id);
      if (!source) return current;
      const listId = createId("list");
      const clone: GroceryList = {
        ...source,
        id: listId,
        title: `${source.title} Copy`,
        archived: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      const items = current.groceryItems
        .filter((item) => item.listId === id)
        .map((item) => ({
          ...item,
          id: createId("item"),
          listId,
          purchased: false,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        }));
      return {
        ...current,
        groceryLists: [clone, ...current.groceryLists],
        groceryItems: [...items, ...current.groceryItems],
        syncQueue: addSyncQueue(current, "create", "groceryList", clone.id),
      };
    });
    showToast("List duplicated.", "good");
  }

  function addMasterGroceryItem(input: MasterGroceryItemInput) {
    if (!input.name.trim()) {
      showToast("Master item name is required.", "warning");
      return;
    }
    if (input.defaultQuantity <= 0 || input.defaultPricePerUnit < 0) {
      showToast("Quantity must be positive and price cannot be negative.", "warning");
      return;
    }
    const duplicate = data.masterGroceryItems.some((item) => item.name.trim().toLowerCase() === input.name.trim().toLowerCase());
    if (duplicate) {
      showToast("This item already exists in master grocery.", "warning");
      return;
    }
    commit((current) => {
      const item: MasterGroceryItem = {
        id: createId("master"),
        name: titleCase(input.name),
        categoryId: input.categoryId,
        icon: input.icon || iconForCategory(current.categories, input.categoryId),
        defaultQuantity: input.defaultQuantity,
        defaultUnit: input.defaultUnit,
        defaultPricePerUnit: input.defaultPricePerUnit,
        defaultActualPricePerUnit: input.defaultActualPricePerUnit,
        priority: input.priority,
        notes: input.notes,
        favorite: input.favorite,
        active: true,
        displayOrder: current.masterGroceryItems.length + 1,
        usageCount: 0,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      return {
        ...current,
        masterGroceryItems: [item, ...current.masterGroceryItems],
        syncQueue: addSyncQueue(current, "create", "masterGroceryItem", item.id),
      };
    });
    showToast("Master grocery item saved.", "good");
  }

  function updateMasterGroceryItem(id: string, patch: Partial<MasterGroceryItem>) {
    commit((current) => ({
      ...current,
      masterGroceryItems: current.masterGroceryItems.map((item) => (item.id === id ? withUpdated(item, patch) : item)),
      syncQueue: addSyncQueue(current, "update", "masterGroceryItem", id),
    }));
  }

  function deleteMasterGroceryItem(id: string) {
    setConfirmation({
      title: "Remove master item",
      message: "This item will be hidden from the master grocery catalog. Existing monthly lists and records will stay unchanged.",
      confirmLabel: "Remove item",
      tone: "warning",
      onConfirm: () => {
        commit((current) => ({
          ...current,
          masterGroceryItems: current.masterGroceryItems.map((item) => (item.id === id ? withUpdated(item, { active: false }) : item)),
          syncQueue: addSyncQueue(current, "update", "masterGroceryItem", id),
        }));
        setConfirmation(null);
        showToast("Master item removed.", "good");
      },
    });
  }

  function addMasterItemsToList(masterIds: string[], listId: string, sourceMasterListId?: string) {
    const targetList = data.groceryLists.find((list) => list.id === listId && !list.archived);
    if (!targetList) {
      showToast("Select a grocery list first.", "warning");
      return;
    }
    const requested = new Set(masterIds);
    const existingNames = new Set(
      data.groceryItems
        .filter((item) => item.listId === listId)
        .map((item) => item.name.trim().toLowerCase()),
    );
    const masters = data.masterGroceryItems.filter(
      (item) => item.active && requested.has(item.id) && !existingNames.has(item.name.trim().toLowerCase()),
    );
    if (!masters.length) {
      showToast("Selected master items already exist in this list.", "warning");
      return;
    }
    const timestamp = nowIso();
    const newItems: GroceryItem[] = masters.map((item) => ({
      id: createId("item"),
      listId,
      name: item.name,
      categoryId: item.categoryId,
      icon: item.icon,
      quantity: item.defaultQuantity,
      unit: item.defaultUnit,
      pricePerUnit: item.defaultPricePerUnit,
      actualPricePerUnit: item.defaultActualPricePerUnit,
      purchased: false,
      priority: item.priority,
      notes: item.notes,
      favorite: item.favorite,
      createdAt: timestamp,
      updatedAt: timestamp,
    }));
    const addedMasterIds = new Set(masters.map((item) => item.id));
    commit((current) => {
      let syncQueue = current.syncQueue;
      newItems.forEach((item) => {
        syncQueue = enqueueSync(current, syncQueue, "create", "groceryItem", item.id);
      });
      masters.forEach((item) => {
        syncQueue = enqueueSync(current, syncQueue, "update", "masterGroceryItem", item.id);
      });
      if (sourceMasterListId) syncQueue = enqueueSync(current, syncQueue, "update", "masterGroceryList", sourceMasterListId);
      return {
        ...current,
        groceryItems: [...newItems, ...current.groceryItems],
        masterGroceryItems: current.masterGroceryItems.map((item) =>
          addedMasterIds.has(item.id)
            ? withUpdated(item, { usageCount: item.usageCount + 1, lastUsedMonthKey: targetList.monthKey })
            : item,
        ),
        masterGroceryLists: sourceMasterListId
          ? current.masterGroceryLists.map((list) =>
              list.id === sourceMasterListId
                ? withUpdated(list, { usageCount: list.usageCount + 1, lastUsedMonthKey: targetList.monthKey })
                : list,
            )
          : current.masterGroceryLists,
        syncQueue,
      };
    });
    showToast(`${newItems.length} master item${newItems.length === 1 ? "" : "s"} added to list.`, "good");
  }

  function carryForwardPreviousMonthList(targetMonthKey: string) {
    const sourceMonthKey = shiftMonthKey(targetMonthKey, -1);
    const sourceList = sortByUpdated(
      data.groceryLists.filter((list) => !list.archived && list.monthKey === sourceMonthKey),
    )[0];
    if (!sourceList) {
      showToast(`No grocery list found for ${monthLabel(sourceMonthKey)}.`, "warning");
      return;
    }
    const sourceItems = listItems(data, sourceList.id);
    if (!sourceItems.length) {
      showToast("Previous month list has no items to carry forward.", "warning");
      return;
    }
    const targetList = data.groceryLists.find((list) => !list.archived && list.monthKey === targetMonthKey);
    const existingNames = new Set(
      targetList
        ? data.groceryItems
            .filter((item) => item.listId === targetList.id)
            .map((item) => item.name.trim().toLowerCase())
        : [],
    );
    const timestamp = nowIso();
    const listId = targetList?.id ?? createId("list");
    const copiedItems: GroceryItem[] = sourceItems
      .filter((item) => !existingNames.has(item.name.trim().toLowerCase()))
      .map((item) => ({
        ...item,
        id: createId("item"),
        listId,
        purchased: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      }));
    if (!copiedItems.length) {
      showToast("Current month already has all previous month items.", "warning");
      return;
    }
    const newList: GroceryList | null = targetList
      ? null
      : {
          id: listId,
          userId: data.profile.id,
          title: `${monthLabel(targetMonthKey)} Grocery`,
          listType: "Monthly",
          monthKey: targetMonthKey,
          archived: false,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
    commit((current) => {
      let syncQueue = current.syncQueue;
      if (newList) syncQueue = enqueueSync(current, syncQueue, "create", "groceryList", newList.id);
      copiedItems.forEach((item) => {
        syncQueue = enqueueSync(current, syncQueue, "create", "groceryItem", item.id);
      });
      return {
        ...current,
        groceryLists: newList ? [newList, ...current.groceryLists] : current.groceryLists,
        groceryItems: [...copiedItems, ...current.groceryItems],
        syncQueue,
      };
    });
    showToast(`${copiedItems.length} item${copiedItems.length === 1 ? "" : "s"} carried forward from ${monthLabel(sourceMonthKey)}.`, "good");
  }

  function addGroceryItem(input: AddGroceryItemInput, force = false) {
    if (!input.name.trim()) {
      showToast("Item name is required.", "warning");
      return;
    }
    if (input.quantity <= 0 || input.pricePerUnit < 0) {
      showToast("Quantity must be positive and price cannot be negative.", "warning");
      return;
    }
    const duplicate = data.groceryItems.some(
      (item) => item.listId === input.listId && item.name.trim().toLowerCase() === input.name.trim().toLowerCase(),
    );
    if (duplicate && !force) {
      setConfirmation({
        title: "Duplicate grocery item",
        message: `${input.name} already exists in this list.`,
        confirmLabel: "Add anyway",
        tone: "warning",
        onConfirm: () => {
          setConfirmation(null);
          addGroceryItem(input, true);
        },
      });
      return;
    }
    commit((current) => {
      const item: GroceryItem = {
        id: createId("item"),
        listId: input.listId,
        name: titleCase(input.name),
        categoryId: input.categoryId,
        icon: input.icon || iconForCategory(current.categories, input.categoryId),
        quantity: input.quantity,
        unit: input.unit,
        pricePerUnit: input.pricePerUnit,
        actualPricePerUnit: input.actualPricePerUnit,
        purchased: false,
        priority: input.priority,
        notes: input.notes,
        favorite: input.favorite,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      const masterExists = current.masterGroceryItems.some(
        (entry) => entry.name.trim().toLowerCase() === input.name.trim().toLowerCase(),
      );
      const masterItem: MasterGroceryItem | null =
        input.saveToMaster && !masterExists
          ? {
              id: createId("master"),
              name: item.name,
              categoryId: input.categoryId,
              icon: item.icon,
              defaultQuantity: input.quantity,
              defaultUnit: input.unit,
              defaultPricePerUnit: input.pricePerUnit,
              defaultActualPricePerUnit: input.actualPricePerUnit,
              priority: input.priority,
              notes: input.notes,
              favorite: input.favorite,
              active: true,
              displayOrder: current.masterGroceryItems.length + 1,
              usageCount: 1,
              lastUsedMonthKey: current.groceryLists.find((list) => list.id === input.listId)?.monthKey,
              createdAt: nowIso(),
              updatedAt: nowIso(),
            }
          : null;
      let syncQueue = addSyncQueue(current, "create", "groceryItem", item.id);
      if (masterItem) syncQueue = enqueueSync(current, syncQueue, "create", "masterGroceryItem", masterItem.id);
      return {
        ...current,
        groceryItems: [item, ...current.groceryItems],
        masterGroceryItems: masterItem ? [masterItem, ...current.masterGroceryItems] : current.masterGroceryItems,
        syncQueue,
      };
    });
    showToast("Grocery item added.", "good");
  }

  function updateGroceryItem(id: string, patch: Partial<GroceryItem>) {
    commit((current) => {
      const existing = current.groceryItems.find((item) => item.id === id);
      if (!existing) return current;
      const updatedItem = withUpdated(existing, patch);
      let syncQueue = addSyncQueue(current, "update", "groceryItem", id);
      let masterGroceryItems = current.masterGroceryItems;
      const actualPrice = Math.max(0, Number(updatedItem.actualPricePerUnit ?? 0));
      const estimatedPrice = Math.max(0, Number(updatedItem.pricePerUnit ?? 0));
      const finalPrice = actualPrice > 0 ? actualPrice : estimatedPrice;
      const finalQuantity = Math.max(0.01, Number(updatedItem.quantity ?? 1));
      if (updatedItem.purchased && current.settings.autoUpdateMasterFromPurchased !== false) {
        const itemName = updatedItem.name.trim().toLowerCase();
        const purchasedList = current.groceryLists.find((list) => list.id === updatedItem.listId);
        const matchingMaster =
          current.masterGroceryItems.find(
            (master) =>
              master.active &&
              master.name.trim().toLowerCase() === itemName &&
              master.categoryId === updatedItem.categoryId &&
              master.defaultUnit === updatedItem.unit,
          ) ??
          current.masterGroceryItems.find(
            (master) => master.active && master.name.trim().toLowerCase() === itemName && master.categoryId === updatedItem.categoryId,
          ) ??
          current.masterGroceryItems.find((master) => master.active && master.name.trim().toLowerCase() === itemName);
        const shouldUpdateMaster =
          matchingMaster &&
          (matchingMaster.defaultQuantity !== finalQuantity ||
            matchingMaster.defaultUnit !== updatedItem.unit ||
            Boolean(purchasedList && matchingMaster.lastUsedMonthKey !== purchasedList.monthKey) ||
            (finalPrice > 0 &&
              (matchingMaster.defaultPricePerUnit !== finalPrice || matchingMaster.defaultActualPricePerUnit !== finalPrice)));
        if (matchingMaster && shouldUpdateMaster) {
          masterGroceryItems = current.masterGroceryItems.map((master) =>
            master.id === matchingMaster.id
              ? withUpdated(master, {
                  defaultQuantity: finalQuantity,
                  defaultUnit: updatedItem.unit,
                  ...(finalPrice > 0
                    ? {
                        defaultPricePerUnit: finalPrice,
                        defaultActualPricePerUnit: finalPrice,
                      }
                    : {}),
                  ...(purchasedList ? { lastUsedMonthKey: purchasedList.monthKey } : {}),
                })
              : master,
          );
          syncQueue = enqueueSync(current, syncQueue, "update", "masterGroceryItem", matchingMaster.id);
        }
      }
      return {
        ...current,
        groceryItems: current.groceryItems.map((item) => (item.id === id ? updatedItem : item)),
        masterGroceryItems,
        syncQueue,
      };
    });
  }

  function deleteGroceryItem(id: string) {
    setConfirmation({
      title: "Delete grocery item",
      message: "This item will be removed from the active list.",
      confirmLabel: "Delete item",
      tone: "danger",
      onConfirm: () => {
        commit((current) => ({
          ...current,
          groceryItems: current.groceryItems.filter((item) => item.id !== id),
          syncQueue: addSyncQueue(current, "delete", "groceryItem", id),
        }));
        setConfirmation(null);
        showToast("Item deleted.", "good");
      },
    });
  }

function deleteGroceryItems(ids: string[]) {
    if (!ids.length) {
      showToast("Select items to delete.", "warning");
      return;
    }
    const multiple = ids.length > 1;
    setConfirmation({
      title: multiple ? "Delete grocery items" : "Delete grocery item",
      message: `${ids.length} grocery item${multiple ? "s" : ""} will be removed from this list.`,
      confirmLabel: multiple ? "Delete items" : "Delete item",
      tone: "danger",
      onConfirm: () => {
        const idSet = new Set(ids);
        commit((current) => {
          let syncQueue = current.syncQueue;
          ids.forEach((id) => {
            syncQueue = enqueueSync(current, syncQueue, "delete", "groceryItem", id);
          });
          return {
            ...current,
            groceryItems: current.groceryItems.filter((item) => !idSet.has(item.id)),
            syncQueue,
          };
        });
        setConfirmation(null);
        showToast(multiple ? "Items deleted." : "Item deleted.", "good");
      },
    });
  }

  function completeListAsExpense(listId: string) {
    const groceryList = data.groceryLists.find((list) => list.id === listId);
    const listMonthKey = groceryList?.monthKey ?? getMonthKey();
    const items = listItems(data, listId).filter((item) => item.purchased);
    const amount = groceryListSummary(items).actualPurchasedAmount;
    if (amount <= 0) {
      showToast("Mark purchased items before creating a grocery expense.", "warning");
      return;
    }
    const existing = data.expenses.find(
      (expense) => expense.source === "Grocery completion" && getMonthKey(new Date(expense.date)) === listMonthKey,
    );
    const input: Omit<Expense, "id" | "userId" | "createdAt" | "updatedAt"> = {
      title: "Grocery list purchase",
      amount,
      categoryId: "cat-grocery",
      paymentMethodId: data.paymentMethods.find((method) => method.default)?.id ?? data.paymentMethods[0]?.id ?? "pay-upi",
      date: listMonthKey === getMonthKey() ? dateInputValue() : `${listMonthKey}-01`,
      paid: true,
      recurring: false,
      recurringRule: undefined,
      receiptName: undefined,
      receiptDataUrl: undefined,
      notes: `Created from ${groceryList?.title ?? "grocery list"} purchased items.`,
      source: "Grocery completion",
      plannedState: "Planned",
    };
    if (existing) {
      updateExpense(existing.id, input);
      showToast("Grocery expense updated.", "good");
      return;
    }
    addExpense(input);
  }

  function addExpense(input: Omit<Expense, "id" | "userId" | "createdAt" | "updatedAt">, force = false) {
    if (!input.title.trim()) {
      showToast("Expense title is required.", "warning");
      return;
    }
    if (input.amount < 0) {
      showToast("Expense amount cannot be negative.", "warning");
      return;
    }
    const duplicate = data.expenses.some(
      (expense) =>
        expense.title.trim().toLowerCase() === input.title.trim().toLowerCase() &&
        expense.date === input.date &&
        Math.round(expense.amount) === Math.round(input.amount),
    );
    if (duplicate && !force) {
      setConfirmation({
        title: "Duplicate expense",
        message: `${input.title} already exists with the same date and amount.`,
        confirmLabel: "Add anyway",
        tone: "warning",
        onConfirm: () => {
          setConfirmation(null);
          addExpense(input, true);
        },
      });
      return;
    }
    commit((current) => {
      const expense: Expense = {
        ...input,
        id: createId("expense"),
        userId: current.profile.id,
        title: titleCase(input.title),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      return {
        ...current,
        expenses: [expense, ...current.expenses],
        syncQueue: addSyncQueue(current, "create", "expense", expense.id),
      };
    });
    showToast("Expense added.", "good");
  }

  function updateExpense(id: string, patch: Partial<Expense>) {
    commit((current) => ({
      ...current,
      expenses: current.expenses.map((expense) => (expense.id === id ? withUpdated(expense, patch) : expense)),
      syncQueue: addSyncQueue(current, "update", "expense", id),
    }));
  }

  function upsertBudget(month: string, totalBudget: number, categoryBudgets: Record<string, number>) {
    if (totalBudget < 0) {
      showToast("Budget cannot be negative.", "warning");
      return;
    }
    commit((current) => {
      const existing = current.budgets.find((budget) => budget.monthKey === month);
      const budget: MonthlyBudget = existing
        ? withUpdated(existing, { totalBudget, categoryBudgets })
        : {
            id: createId("budget"),
            monthKey: month,
            totalBudget,
            categoryBudgets,
            createdAt: nowIso(),
            updatedAt: nowIso(),
          };
      return {
        ...current,
        budgets: existing
          ? current.budgets.map((entry) => (entry.id === existing.id ? budget : entry))
          : [budget, ...current.budgets],
        syncQueue: addSyncQueue(current, existing ? "update" : "create", "budget", budget.id),
      };
    });
    showToast("Budget saved.", "good");
  }

  function addRecurringBill(input: Omit<RecurringBill, "id" | "createdAt" | "updatedAt">) {
    if (!input.title.trim()) {
      showToast("Bill title is required.", "warning");
      return;
    }
    if (input.amount < 0 || input.dueDay < 1 || input.dueDay > 31) {
      showToast("Bill amount and due day need valid values.", "warning");
      return;
    }
    commit((current) => {
      const bill: RecurringBill = {
        ...input,
        title: titleCase(input.title),
        id: createId("bill"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      return {
        ...current,
        recurringBills: [bill, ...current.recurringBills],
        syncQueue: addSyncQueue(current, "create", "bill", bill.id),
      };
    });
    showToast("Recurring bill added.", "good");
  }

  function updateSettings(patch: Partial<AppData["settings"]>) {
    const nextSettings = settingsWithDefaults({ ...data.settings, ...patch });
    applyVisualSettings(nextSettings);
    commit((current) => ({ ...current, settings: settingsWithDefaults({ ...current.settings, ...patch }) }));
  }

  function updateProfile(patch: Partial<AppData["profile"]>) {
    commit((current) => ({ ...current, profile: withUpdated(current.profile, patch) }));
  }

  function addCategory(input: CategoryInput) {
    if (!input.name.trim()) {
      showToast("Category name is required.", "warning");
      return undefined;
    }
    const name = titleCase(input.name.trim());
    const existing = data.categories.find((category) => category.type === input.type && category.name.trim().toLowerCase() === name.toLowerCase());
    if (existing) {
      if (existing.archived) {
        commit((current) => ({
          ...current,
          categories: current.categories.map((category) => (category.id === existing.id ? { ...category, archived: false, icon: input.icon, color: input.color } : category)),
          syncQueue: addSyncQueue(current, "update", "category", existing.id),
        }));
        showToast("Category restored.", "good");
      } else {
        showToast("Category already exists. Selected existing category.", "warning");
      }
      return existing.id;
    }
    const categoryId = createId("category");
    commit((current) => {
      const category: Category = {
        id: categoryId,
        ...input,
        name,
        archived: false,
        displayOrder: current.categories.length + 1,
      };
      return {
        ...current,
        categories: [...current.categories, category],
        syncQueue: addSyncQueue(current, "create", "category", category.id),
      };
    });
    showToast("Category added.", "good");
    return categoryId;
  }

  function updateCategory(id: string, patch: Partial<Category>) {
    commit((current) => ({
      ...current,
      categories: current.categories.map((category) => (category.id === id ? { ...category, ...patch } : category)),
      syncQueue: addSyncQueue(current, "update", "category", id),
    }));
  }

  function deleteCategory(id: string) {
    const category = data.categories.find((entry) => entry.id === id);
    if (!category) return;
    const activeSameType = data.categories.filter((entry) => entry.type === category.type && !entry.archived);
    const usageCount =
      data.masterGroceryItems.filter((item) => item.active && item.categoryId === id).length +
      data.groceryItems.filter((item) => item.categoryId === id).length +
      data.expenses.filter((expense) => expense.categoryId === id).length +
      data.recurringBills.filter((bill) => bill.categoryId === id).length +
      data.budgets.filter((budget) => Object.prototype.hasOwnProperty.call(budget.categoryBudgets, id)).length;
    if (usageCount > 0) {
      showToast("This category is in use. Hide it instead of deleting.", "warning");
      return;
    }
    if (!category.archived && activeSameType.length <= 1) {
      showToast("Keep at least one active category.", "warning");
      return;
    }
    setConfirmation({
      title: "Delete category",
      message: `${category.name} will be permanently removed. This cannot be undone.`,
      confirmLabel: "Delete category",
      tone: "danger",
      onConfirm: () => {
        commit((current) => ({
          ...current,
          categories: current.categories.filter((entry) => entry.id !== id),
          syncQueue: addSyncQueue(current, "delete", "category", id),
        }));
        setConfirmation(null);
        showToast("Category deleted.", "good");
      },
    });
  }

  function markNotification(id: string, read: boolean) {
    commit((current) => ({
      ...current,
      notifications: current.notifications.map((notification) =>
        notification.id === id ? withUpdated(notification, { read }) : notification,
      ),
    }));
  }

  function clearReadNotifications() {
    commit((current) => ({ ...current, notifications: current.notifications.filter((notification) => !notification.read) }));
    showToast("Read notifications cleared.", "good");
  }

  async function handleCloudAuth(mode: AuthMode, form: FormData) {
    try {
      const firebase = await import("./services/firebase");
      const email = valueOf(form, "email");
      const password = valueOf(form, "password");
      const name = valueOf(form, "name");
      if (mode === "forgot") {
        await firebase.resetPassword(email);
        showToast("Password reset email sent.", "good");
        setAuthMode("login");
        return;
      }
      if (mode === "signup") {
        if (password !== valueOf(form, "confirmPassword")) {
          showToast("Passwords do not match.", "warning");
          return;
        }
        if (!form.get("terms")) {
          showToast("Terms acknowledgement is required.", "warning");
          return;
        }
      }
      setSyncStatus("syncing");
      const user = mode === "signup" ? await firebase.signUpEmail(name, email, password) : await firebase.signInEmail(email, password);
      const cloudData = await firebase.pullAppDataFromCloud(user.uid, data);
      setPendingCloud({ user, cloudData });
      setAuthMode(null);
      setSyncStatus("synced");
    } catch (error) {
      setSyncStatus("failed");
      showToast(error instanceof Error ? error.message : "Cloud authentication failed.", "danger");
    }
  }

  async function handleGoogleAuth() {
    try {
      const firebase = await import("./services/firebase");
      setSyncStatus("syncing");
      const user = await firebase.signInGoogle();
      if (!user) return;
      await activateCloudOnlySession(firebase, user);
    } catch (error) {
      setSyncStatus("failed");
      showToast(error instanceof Error ? error.message : "Google sign-in failed.", "danger");
    }
  }

  async function applyCloudChoice(choice: "merge" | "cloud" | "local") {
    if (!pendingCloud) return;
    try {
      const firebase = await import("./services/firebase");
      setSyncStatus("syncing");
      if (choice === "local") {
        const localData: AppData = {
          ...data,
          profile: {
            ...data.profile,
            accessMode: "guest",
            email: undefined,
            avatarUrl: undefined,
            updatedAt: nowIso(),
          },
          syncQueue: [],
        };
        setData(localData);
        await saveLocalData(localData);
        setPendingCloud(null);
        setNeedsWelcome(false);
        setSyncStatus("local");
        showToast("Kept local guest workspace.", "good");
        return;
      }
      const freshCloudData = normalizeData(createStarterData());
      const nextData =
        choice === "merge"
          ? withCloudProfile(mergeAppData(withCloudProfile(data, pendingCloud.user), pendingCloud.cloudData), pendingCloud.user)
          : withCloudProfile(pendingCloud.cloudData ?? freshCloudData, pendingCloud.user);
      setData(nextData);
      await firebase.pushAppDataToCloud(pendingCloud.user.uid, nextData);
      await saveLocalData(nextData);
      setNeedsWelcome(false);
      setPendingCloud(null);
      setSyncStatus("synced");
      addNotification("sync", "Cloud sync complete", "Guest and cloud data are protected with your selected merge choice.");
      showToast("Cloud workspace synced.", "good");
    } catch (error) {
      setSyncStatus("failed");
      showToast(error instanceof Error ? error.message : "Cloud merge failed.", "danger");
    }
  }

  async function manualSync() {
    if (data.profile.accessMode !== "cloud") {
      showToast("Sign in before manual cloud sync.", "warning");
      return;
    }
    if (!cloudReady) {
      showToast("Firebase configuration is missing.", "warning");
      return;
    }
    try {
      const firebase = await import("./services/firebase");
      setSyncStatus("syncing");
      await firebase.pushAppDataToCloud(data.profile.id, { ...data, syncQueue: [] });
      commit((current) => ({ ...current, profile: { ...current.profile, lastSyncAt: nowIso() }, syncQueue: [] }));
      setSyncStatus("synced");
      addNotification("sync", "Manual sync complete", "Cloud backup was refreshed successfully.");
      showToast("Cloud sync complete.", "good");
    } catch (error) {
      setSyncStatus("failed");
      showToast(error instanceof Error ? error.message : "Cloud sync failed.", "danger");
    }
  }

  async function signOutCloudMode() {
    try {
      if (cloudReady && data.profile.accessMode === "cloud") {
        const firebase = await import("./services/firebase");
        await firebase.cloudSignOut();
      }
    } catch {
      // Local mode switch should still be available if Firebase sign-out fails.
    }
    updateProfile({ accessMode: "guest", email: undefined, avatarUrl: undefined });
    setSyncStatus("local");
    showToast("Signed out. Local guest mode is active.", "good");
  }

  function resetLocalWorkspace() {
    setConfirmation({
      title: "Reset local workspace",
      message: "All local grocery, expense, budget, receipt preview, and settings data will be replaced with a fresh starter workspace.",
      confirmLabel: "Reset workspace",
      tone: "danger",
      onConfirm: async () => {
        const fresh = normalizeData(createStarterData());
        setData(fresh);
        await clearLocalData();
        await saveLocalData(fresh);
        setConfirmation(null);
        setSyncStatus("local");
        showToast("Local workspace reset.", "good");
      },
    });
  }

  function restoreDefaults() {
    commit((current) => ({
      ...current,
      categories: defaultCategories,
      paymentMethods: defaultPaymentMethods,
      masterGroceryItems: makeDefaultMasterItems(),
      masterGroceryLists: makeDefaultMasterLists(),
    }));
    showToast("Default categories, payments, and master grocery restored.", "good");
  }

  async function handleBackupImport(file: File | null) {
    if (!file) return;
    try {
      const backup = await parseBackupFile(file);
      setConfirmation({
        title: "Import backup",
        message: "Choose confirm to merge this backup into the current workspace using latest updated records.",
        confirmLabel: "Merge backup",
        tone: "warning",
        onConfirm: () => {
          setData((current) => mergeAppData(current, backup));
          setConfirmation(null);
          showToast("Backup merged.", "good");
        },
      });
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Backup import failed.", "danger");
    }
  }

  async function runExport(options: ExportOptions) {
    setExportBusy(true);
    setExportDone("");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      const exporters = await import("./services/exporters");
      if (options.reportType === "grocery") exporters.exportGroceryPdf(data, options);
      if (options.reportType === "expense") exporters.exportExpensePdf(data, options);
      if (options.reportType === "workbook") await exporters.exportWorkbook(data, options.monthKey);
      setExportDone(
        options.reportType === "workbook"
          ? "Excel workbook exported."
          : options.reportType === "grocery"
            ? "Grocery PDF exported."
            : "PDF exported.",
      );
      addNotification("export", "Export completed", "Your file was generated successfully.");
      showToast("Export completed.", "good");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Export failed.", "danger");
    } finally {
      setExportBusy(false);
    }
  }

  async function exportPurchasedGroceryMonth(targetMonthKey: string, format: "pdf" | "excel") {
    setExportBusy(true);
    setExportDone("");
    try {
      const exporters = await import("./services/exporters");
      if (format === "pdf") {
        exporters.exportPurchasedGroceryMonthPdf(data, targetMonthKey);
      } else {
        await exporters.exportPurchasedGroceryMonthExcel(data, targetMonthKey);
      }
      const label = format === "pdf" ? "PDF" : "Excel";
      setExportDone(`${label} exported.`);
      addNotification("export", "Export completed", `${monthLabel(targetMonthKey)} purchased grocery ${label} exported.`);
      showToast(`${label} exported.`, "good");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Export failed.", "danger");
    } finally {
      setExportBusy(false);
    }
  }

  function readReceipt(file: File | null, onReady: (receipt: { name: string; dataUrl: string }) => void) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Receipt must be an image file.", "warning");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast("Receipt image must be under 4 MB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onReady({ name: file.name, dataUrl: String(reader.result) });
    reader.onerror = () => showToast("Receipt preview failed.", "danger");
    reader.readAsDataURL(file);
  }

  if (booting) {
    return <SplashScreen loading />;
  }

  if (needsWelcome) {
    return (
      <>
        <LiveBackground enabled motion="full" />
        <InteractionSound enabled={visualSettings.soundEffects && visualSettings.soundVolume !== "Off"} volume={visualSettings.soundVolume} />
        <SplashScreen loading={false} compact />
        <AccessScreen
          cloudReady={cloudReady}
          onGuest={enterGuest}
          onLogin={() => setAuthMode("login")}
          onSignup={() => setAuthMode("signup")}
          onGoogle={handleGoogleAuth}
        />
        <AuthModal
          mode={authMode}
          cloudReady={cloudReady}
          onClose={() => setAuthMode(null)}
          onMode={setAuthMode}
          onSubmit={handleCloudAuth}
          onGoogle={handleGoogleAuth}
        />
        <MergeChoiceModal pending={pendingCloud} onChoose={applyCloudChoice} onClose={() => setPendingCloud(null)} />
        <ToastView toast={toast} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <LiveBackground enabled={visualSettings.floatingBackground && visualSettings.motion !== "off"} motion={visualSettings.motion} />
      <InteractionSound enabled={visualSettings.soundEffects && visualSettings.soundVolume !== "Off"} volume={visualSettings.soundVolume} />
      <ParallaxDriver enabled={visualSettings.parallax && visualSettings.motion !== "off"} />
      <CursorGlow enabled={visualSettings.cursorEffects && visualSettings.motion !== "off"} />
      <Sidebar view={view} unreadCount={unreadCount} onNavigate={navigate} />
      <main className="workspace">
        <TopBar
          data={{ ...data, settings: visualSettings }}
          monthKey={monthKey}
          syncStatus={syncStatus}
          online={online}
          unreadCount={unreadCount}
          onMonthChange={setMonthKey}
          onOpenSearch={() => setSearchOpen(true)}
          onTheme={() =>
            updateSettings({
              theme: visualSettings.theme === "light" ? "dark" : visualSettings.theme === "dark" ? "system" : "light",
            })
          }
          onNavigate={navigate}
        />
        {!online ? (
          <div className="offline-strip">
            <Cloud size={18} />
            Offline mode. Changes are saved locally and sync can retry after reconnection.
          </div>
        ) : null}
        {view === "home" ? (
          <DashboardScreen
            data={data}
            monthKey={monthKey}
            onQuick={openQuick}
            onNavigate={navigate}
            onExport={() => setExportOpen(true)}
          />
        ) : null}
        {view === "groceries" ? (
          <GroceriesScreen
            data={data}
            monthKey={monthKey}
            activeListId={activeList?.id}
            onMonthChange={setMonthKey}
            onQuick={openQuick}
            onCreateList={createList}
            onUpdateList={updateList}
            onDuplicateList={duplicateList}
            onDeleteList={deleteList}
            onAddItem={addGroceryItem}
            onUpdateItem={updateGroceryItem}
            onDeleteItem={deleteGroceryItem}
            onDeleteItems={deleteGroceryItems}
            onAddMasterItem={addMasterGroceryItem}
            onUpdateMasterItem={updateMasterGroceryItem}
            onDeleteMasterItem={deleteMasterGroceryItem}
            onAddMasterItems={addMasterItemsToList}
            onAddCategory={addCategory}
            onUpdateCategory={updateCategory}
            onDeleteCategory={deleteCategory}
            onCarryForwardPreviousMonth={carryForwardPreviousMonthList}
            onCompleteList={completeListAsExpense}
            onExport={() => setExportOpen(true)}
          />
        ) : null}
        {view === "expenses" ? (
          <ExpensesScreen
            data={data}
            monthKey={monthKey}
            onMonthChange={setMonthKey}
            onOpenGrocery={() => navigate("groceries")}
            exportBusy={exportBusy}
            onExportPdf={() => exportPurchasedGroceryMonth(monthKey, "pdf")}
            onExportExcel={() => exportPurchasedGroceryMonth(monthKey, "excel")}
          />
        ) : null}
        {view === "notifications" ? (
          <NotificationsScreen
            notifications={data.notifications}
            onMark={markNotification}
            onClearRead={clearReadNotifications}
          />
        ) : null}
        {view === "settings" ? (
          <SettingsScreen
            data={{ ...data, settings: visualSettings }}
            syncStatus={syncStatus}
            cloudReady={cloudReady}
            onProfile={updateProfile}
            onSettings={updateSettings}
            onManualSync={manualSync}
            onSignOut={signOutCloudMode}
            onBackup={() => downloadJsonBackup(data)}
            onImport={handleBackupImport}
            onReset={resetLocalWorkspace}
            onRestoreDefaults={restoreDefaults}
            onLogin={() => setAuthMode("login")}
          />
        ) : null}
      </main>
      <button type="button" className="floating-add" onClick={() => setQuickMode("grocery")} aria-label="Quick add">
        <Plus size={24} />
      </button>
      <MobileNav view={view} unreadCount={unreadCount} onNavigate={navigate} />
      <QuickAddModal
        mode={quickMode}
        data={data}
        monthKey={monthKey}
        onClose={() => setQuickMode(null)}
        onMode={setQuickMode}
        onCreateList={createList}
        onAddItem={addGroceryItem}
        onAddExpense={addExpense}
        onUpsertBudget={upsertBudget}
        onAddBill={addRecurringBill}
        onReceipt={readReceipt}
      />
      <SearchModal data={data} open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={navigate} />
      <ExportModal
        data={data}
        monthKey={monthKey}
        open={exportOpen}
        busy={exportBusy}
        done={exportDone}
        onClose={() => {
          setExportOpen(false);
          setExportDone("");
        }}
        onExport={runExport}
      />
      <AuthModal
        mode={authMode}
        cloudReady={cloudReady}
        onClose={() => setAuthMode(null)}
        onMode={setAuthMode}
        onSubmit={handleCloudAuth}
        onGoogle={handleGoogleAuth}
      />
      <MergeChoiceModal pending={pendingCloud} onChoose={applyCloudChoice} onClose={() => setPendingCloud(null)} />
      <ReceiptModal expense={receiptPreview} onClose={() => setReceiptPreview(null)} />
      <ConfirmationModal confirmation={confirmation} onClose={() => setConfirmation(null)} />
      <ToastView toast={toast} />
    </div>
  );
}

function SplashScreen({ loading, compact = false }: { loading: boolean; compact?: boolean }) {
  return (
    <section className={`splash ${compact ? "splash--compact" : ""}`} aria-live="polite">
      <div className="splash-orbit" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <BrandMark size="lg" />
      {loading ? (
        <div className="skeleton-rail">
          <span />
        </div>
      ) : null}
    </section>
  );
}

function AccessScreen({
  cloudReady,
  onGuest,
  onLogin,
  onSignup,
  onGoogle,
}: {
  cloudReady: boolean;
  onGuest: () => void;
  onLogin: () => void;
  onSignup: () => void;
  onGoogle: () => void;
}) {
  return (
    <main className="access-screen">
      <section className="access-visual">
        <div className="premium-illustration" aria-hidden="true">
          <div className="basket-visual">
            <span className="leaf-one" />
            <span className="leaf-two" />
            <span className="bottle" />
            <span className="grain" />
          </div>
          <div className="khata-visual">
            <i />
            <i />
            <i />
            <strong>₹</strong>
          </div>
        </div>
        <div className="access-title">
          <span className="eyebrow">Personal Household Ledger</span>
          <h1>Grocery Khata</h1>
          <p>Plan groceries. Track expenses. Save smarter.</p>
        </div>
      </section>
      <section className="access-card">
        <BrandMark size="md" withText={false} />
        <h2>Open Your Workspace</h2>
        <div className="access-actions">
          <button type="button" className="primary-button" onClick={onGuest}>
            <Sparkles size={18} />
            Continue as Guest
          </button>
          <button type="button" className="secondary-button google-button" onClick={onGoogle} disabled={!cloudReady}>
            <span className="google-mark" aria-hidden="true">G</span>
            Continue with Google
          </button>
          <button type="button" className="ghost-button" onClick={onLogin}>
            Login with Email
          </button>
          <button type="button" className="ghost-button" onClick={onSignup}>
            Create Account
          </button>
        </div>
        <div className={`status-pill ${cloudReady ? "status-pill--good" : "status-pill--warning"}`}>
          <ShieldCheck size={16} />
          {cloudReady ? "Cloud sync ready" : "Guest mode ready. Add Firebase env values for cloud sync."}
        </div>
      </section>
    </main>
  );
}

function Sidebar({
  view,
  unreadCount,
  onNavigate,
}: {
  view: ViewKey;
  unreadCount: number;
  onNavigate: (view: ViewKey) => void;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <BrandMark size="sm" />
      </div>
      <nav className="sidebar-nav" aria-label="Main">
        {navItems.map((item) => (
          <button
            type="button"
            key={item.key}
            className={view === item.key ? "is-active" : ""}
            onClick={() => onNavigate(item.key)}
          >
            <AppIcon name={item.icon} />
            <span>{item.label}</span>
            {item.key === "notifications" && unreadCount > 0 ? <em>{unreadCount}</em> : null}
          </button>
        ))}
      </nav>
    </aside>
  );
}

function TopBar({
  data,
  monthKey,
  syncStatus,
  online,
  unreadCount,
  onMonthChange,
  onOpenSearch,
  onTheme,
  onNavigate,
}: {
  data: AppData;
  monthKey: string;
  syncStatus: SyncStatus;
  online: boolean;
  unreadCount: number;
  onMonthChange: (month: string) => void;
  onOpenSearch: () => void;
  onTheme: () => void;
  onNavigate: (view: ViewKey) => void;
}) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <header className="topbar">
      <div className="topbar-title">
        <div>
          <span className="eyebrow">{greeting}</span>
          <h1>{data.profile.name}</h1>
        </div>
      </div>
      <div className="topbar-actions">
        <label className="month-control">
          <CalendarDays size={16} />
          <input type="month" value={monthKey} onChange={(event) => onMonthChange(event.target.value || getMonthKey())} />
        </label>
        <button type="button" className="search-button" onClick={onOpenSearch}>
          <Search size={17} />
          <span>Search</span>
        </button>
        <button type="button" className={`sync-chip sync-chip--${syncStatus}`} onClick={() => onNavigate("settings")}>
          <Cloud size={16} />
          {online ? syncStatus : "offline"}
        </button>
        <button type="button" className="icon-button" onClick={onTheme} aria-label="Switch theme">
          {data.settings.theme === "dark" ? <Moon size={18} /> : data.settings.theme === "light" ? <Sun size={18} /> : <SlidersHorizontal size={18} />}
        </button>
        <button type="button" className="icon-button badge-button" onClick={() => onNavigate("notifications")} aria-label="Notifications">
          <Bell size={18} />
          {unreadCount > 0 ? <span>{unreadCount}</span> : null}
        </button>
        <button type="button" className="avatar-button" onClick={() => onNavigate("settings")}>
          {data.profile.avatarUrl ? <img src={data.profile.avatarUrl} alt="" /> : <span>{data.profile.name.slice(0, 2).toUpperCase()}</span>}
        </button>
      </div>
    </header>
  );
}

function MobileNav({ view, unreadCount, onNavigate }: { view: ViewKey; unreadCount: number; onNavigate: (view: ViewKey) => void }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navItems
        .filter((item) => item.key !== "notifications")
        .map((item) => (
          <button key={item.key} type="button" className={view === item.key ? "is-active" : ""} onClick={() => onNavigate(item.key)}>
            <AppIcon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      <button type="button" className={view === "notifications" ? "is-active" : ""} onClick={() => onNavigate("notifications")}>
        <Bell size={18} />
        <span>Alerts</span>
        {unreadCount > 0 ? <em>{unreadCount}</em> : null}
      </button>
    </nav>
  );
}

function DashboardScreen({
  data,
  monthKey,
  onQuick,
  onNavigate,
  onExport,
}: {
  data: AppData;
  monthKey: string;
  onQuick: (mode: QuickMode) => void;
  onNavigate: (view: ViewKey) => void;
  onExport: () => void;
}) {
  const monthlyRecords = groceryMonthRecords(data);
  const currentRecord = groceryRecordForMonth(data, monthKey);
  const previousRecord = monthlyRecords.find((record) => record.monthKey === shiftMonthKey(monthKey, -1));
  const monthDifference = currentRecord.purchasedAmount - (previousRecord?.purchasedAmount ?? 0);
  const categoryRows = groceryCategoryRecords(data, monthKey);
  const topCategory = categoryRows[0];
  const currentLists = data.groceryLists
    .filter((list) => !list.archived && list.monthKey === monthKey)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const currentListRows = currentLists.map((list) => ({ list, summary: groceryListSummary(listItems(data, list.id)) }));
  const monthItems = groceryItemsForMonth(data, monthKey);
  const pendingItems = monthItems
    .filter((item) => !item.purchased)
    .sort((a, b) => {
      const priorityRank: Record<Priority, number> = { High: 0, Normal: 1, Low: 2 };
      return priorityRank[a.priority] - priorityRank[b.priority] || b.updatedAt.localeCompare(a.updatedAt);
    })
    .slice(0, 6);
  const activeMasterItems = data.masterGroceryItems.filter((item) => item.active);
  const favoriteMasterItems = activeMasterItems
    .filter((item) => item.favorite)
    .sort((a, b) => b.usageCount - a.usageCount || a.displayOrder - b.displayOrder)
    .slice(0, 6);
  const groceryCategories = data.categories.filter((category) => category.type === "grocery" && !category.archived);
  const plannerCompletion = Math.round(safePercent(currentRecord.purchasedItems, currentRecord.totalItems));
  const monthCompareValue = previousRecord ? `${monthDifference >= 0 ? "+" : "-"}${formatCurrency(Math.abs(monthDifference), true)}` : formatCurrency(currentRecord.purchasedAmount, true);
  const monthCompareDetail = previousRecord ? `Compared with ${monthLabel(previousRecord.monthKey)}` : "First recorded month";
  const nextAction =
    currentRecord.totalItems === 0
      ? {
          icon: "ListPlus",
          tone: "gold",
          title: "Start this month's grocery list",
          detail: "Use the master file to build this month without retyping regular items.",
          cta: "New List",
          action: () => onQuick("list"),
        }
      : currentRecord.pendingItems > 0
        ? {
            icon: "ShoppingBasket",
            tone: "forest",
            title: `${currentRecord.pendingItems} item${currentRecord.pendingItems === 1 ? "" : "s"} still pending`,
            detail: "Open the grocery builder, mark purchased items, and update actual prices.",
            cta: "Open List",
            action: () => onNavigate("groceries"),
          }
        : {
            icon: "FileText",
            tone: "sage",
            title: "Month grocery record is ready",
            detail: "Everything is purchased. Export the month record for your khata.",
            cta: "Export",
            action: onExport,
          };

  return (
    <div className="screen">
      <section className="hero-panel dashboard-grocery-hero">
        <div>
          <span className="eyebrow">{monthLabel(monthKey)}</span>
          <h2>Rasoi Khata Dashboard</h2>
          <p>Smart monthly grocery planning for your home.</p>
        </div>
        <div className="dashboard-kitchen-badge" aria-label="Kitchen grocery quote">
          <span className="dashboard-kitchen-badge__icons" aria-hidden="true">
            <MotionLogo icon="Wheat" tone="gold" />
            <MotionLogo icon="ShoppingBasket" tone="forest" />
            <MotionLogo icon="ReceiptIndianRupee" tone="sage" />
          </span>
          <blockquote>“रसोई सधी रहे, हिसाब साफ रहे।”</blockquote>
          <small>{currentRecord.purchasedItems}/{currentRecord.totalItems} purchased | {formatCurrency(currentRecord.purchasedAmount, true)} actual spend</small>
        </div>
        <div className="hero-actions">
          <button type="button" className="primary-button" onClick={() => onQuick("list")}>
            <Plus size={18} />
            New Grocery List
          </button>
          <button type="button" className="secondary-button" onClick={() => onNavigate("groceries")}>
            <AppIcon name="ListPlus" size={18} />
            Add From Master
          </button>
        </div>
      </section>

      <section className="summary-grid dashboard-grocery-summary">
        <SummaryCard icon="ReceiptIndianRupee" label="Month Grocery Spend" value={formatCurrency(currentRecord.purchasedAmount, true)} detail={`${currentRecord.purchasedItems} purchased items`} tone="forest" />
        <SummaryCard icon="ShoppingBasket" label="Estimated Total" value={formatCurrency(currentRecord.estimatedTotal, true)} detail={`${currentRecord.totalItems} list items`} tone="gold" />
        <SummaryCard icon="CircleCheckBig" label="Purchased" value={`${currentRecord.purchasedItems}/${currentRecord.totalItems}`} detail={`${plannerCompletion}% completed`} tone="sage" />
        <SummaryCard icon="PackageOpen" label="Pending Value" value={formatCurrency(currentRecord.pendingAmount, true)} detail={`${currentRecord.pendingItems} pending items`} tone="coral" />
      </section>

      <section className="dashboard-insight-strip" aria-label="Dashboard insights and actions">
        <DashboardInsightChip
          icon="ChartNoAxesCombined"
          label="Top Category"
          value={topCategory ? formatCurrency(topCategory.purchasedAmount, true) : formatCurrency(0, true)}
          detail={topCategory?.category.name ?? "No purchases yet"}
          tone="mint"
        />
        <DashboardInsightChip icon="TrendingUp" label="Vs Last Month" value={monthCompareValue} detail={monthCompareDetail} tone={monthDifference > 0 ? "coral" : "sage"} />
        <div className="dashboard-quick-toolbar" aria-label="Quick dashboard actions">
          <button type="button" className="secondary-button" onClick={() => onNavigate("groceries")}>
            <AppIcon name="Archive" size={17} />
            Master File
          </button>
          <button type="button" className="secondary-button" onClick={() => onNavigate("expenses")}>
            <AppIcon name="ReceiptIndianRupee" size={17} />
            Month Records
          </button>
          <button type="button" className="secondary-button" onClick={onExport}>
            <FileText size={17} />
            Export
          </button>
        </div>
      </section>

      <section className="dashboard-grocery-grid">
        <article className="panel dashboard-planner-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Planner</span>
              <h3>Current Month Grocery Planner</h3>
            </div>
            <span className="tiny-chip">{plannerCompletion}% done</span>
          </header>
          <div className="dashboard-planner-body">
            <div className="dashboard-planner-ring" style={{ "--planner-percent": plannerCompletion } as CSSProperties}>
              <span>
                <b>{plannerCompletion}%</b>
                <small>{currentRecord.purchasedItems}/{currentRecord.totalItems} items</small>
              </span>
            </div>
            <div className="planner-mini-grid">
              <SummaryPill label="Actual" value={formatCurrency(currentRecord.purchasedAmount, true)} />
              <SummaryPill label="Pending" value={formatCurrency(currentRecord.pendingAmount, true)} />
              <SummaryPill label="Lists" value={String(currentRecord.lists)} />
            </div>
          </div>
        </article>

        <DashboardMotionScene
          completion={plannerCompletion}
          purchased={currentRecord.purchasedItems}
          total={currentRecord.totalItems}
          amount={currentRecord.purchasedAmount}
        />

        <article className="panel dashboard-next-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Next Step</span>
              <h3>Best Action</h3>
            </div>
            <span className="tiny-chip">{monthLabel(monthKey)}</span>
          </header>
          <div className="dashboard-next-card">
            <MotionLogo icon={nextAction.icon} tone={nextAction.tone} />
            <span>
              <b>{nextAction.title}</b>
              <small>{nextAction.detail}</small>
            </span>
            <button type="button" className="primary-button" onClick={nextAction.action}>
              {nextAction.cta}
              <ChevronRight size={16} />
            </button>
          </div>
        </article>

        <article className="panel dashboard-active-lists-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Lists</span>
              <h3>Active Grocery Lists</h3>
            </div>
            <button type="button" className="small-button" onClick={() => onNavigate("groceries")}>
              Open
            </button>
          </header>
          {currentListRows.length ? (
            <div className="dashboard-list-stack">
              {currentListRows.slice(0, 5).map(({ list, summary: listRowSummary }) => {
                const completion = Math.round(safePercent(listRowSummary.purchasedItems, listRowSummary.totalItems));
                return (
                  <button type="button" key={list.id} className="dashboard-list-card" onClick={() => onNavigate("groceries")} style={{ "--record-percent": completion } as CSSProperties}>
                    <MotionLogo icon="ShoppingBasket" tone="gold" />
                    <span>
                      <b>{list.title}</b>
                      <small>{list.listType} | {listRowSummary.purchasedItems}/{listRowSummary.totalItems} purchased</small>
                      <i />
                    </span>
                    <strong>{formatCurrency(listRowSummary.actualPurchasedAmount, true)}</strong>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="ListPlus" title="No grocery list this month" message="Create this month's grocery list from the master file." actionLabel="New List" onAction={() => onQuick("list")} />
          )}
        </article>

        <article className="panel dashboard-category-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Current month</span>
              <h3>Category Grocery Spend</h3>
            </div>
            <button type="button" className="small-button" onClick={() => onNavigate("expenses")}>
              Records
            </button>
          </header>
          {categoryRows.length ? (
            <div className="dashboard-category-layout">
              <DonutChart slices={categoryRows.slice(0, 6).map((row) => ({ label: row.category.name, amount: row.purchasedAmount, color: row.category.color }))} />
              <div className="grocery-category-rank-list dashboard-category-ranks">
                {categoryRows.slice(0, 6).map((row) => (
                  <article key={row.category.id} style={{ "--record-color": row.category.color, "--record-percent": row.percent } as CSSProperties}>
                    <GroceryIconBadge name={row.category.icon || "ShoppingBasket"} color={premiumCategoryColor(row.category)} size="xs" />
                    <span>
                      <b>{row.category.name}</b>
                      <small>{row.percent}% share</small>
                    </span>
                    <strong>{formatCurrency(row.purchasedAmount, true)}</strong>
                    <i />
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon="ChartPie" title="No purchased category spend" message="Mark grocery items as purchased to see category spend." />
          )}
        </article>

        <article className="panel dashboard-master-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Master File</span>
              <h3>Favorite Quick Add Items</h3>
            </div>
            <span className="tiny-chip">{activeMasterItems.length} master items</span>
          </header>
          {favoriteMasterItems.length ? (
            <div className="dashboard-master-grid">
              {favoriteMasterItems.map((item) => {
                const category = categoryById(data.categories, item.categoryId);
                return (
                  <button type="button" key={item.id} className="dashboard-master-item" onClick={() => onNavigate("groceries")}>
                    <GroceryIconBadge name={item.icon || category?.icon || "ShoppingBasket"} color={premiumCategoryColor(category)} size="sm" />
                    <span>
                      <b>{item.name}</b>
                      <small>{item.defaultQuantity} {item.defaultUnit} | {formatCurrency(item.defaultPricePerUnit, true)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="Archive" title="No favorite master items" message="Mark regular grocery items as favorite in the master file." actionLabel="Open Master" onAction={() => onNavigate("groceries")} />
          )}
        </article>

        <article className="panel dashboard-months-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">History</span>
              <h3>Monthwise Grocery Records</h3>
            </div>
            <button type="button" className="small-button" onClick={() => onNavigate("expenses")}>
              Open
            </button>
          </header>
          {monthlyRecords.length ? (
            <div className="dashboard-month-stack">
              {monthlyRecords.slice(0, 6).map((record) => {
                const completion = Math.round(safePercent(record.purchasedItems, record.totalItems));
                return (
                  <button type="button" key={record.monthKey} className={`dashboard-month-card ${record.monthKey === monthKey ? "is-active" : ""}`} onClick={() => onNavigate("expenses")} style={{ "--record-percent": completion } as CSSProperties}>
                    <span>
                      <b>{monthLabel(record.monthKey)}</b>
                      <small>{record.purchasedItems}/{record.totalItems} purchased</small>
                    </span>
                    <strong>{formatCurrency(record.purchasedAmount, true)}</strong>
                    <i />
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="CalendarDays" title="No month records" message="Create a grocery list to start monthwise records." />
          )}
        </article>

        <article className="panel dashboard-pending-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">To buy</span>
              <h3>Pending Grocery Items</h3>
            </div>
            <span className="tiny-chip">{currentRecord.pendingItems} pending</span>
          </header>
          {pendingItems.length ? (
            <div className="compact-list dashboard-pending-list">
              {pendingItems.map((item) => {
                const category = categoryById(data.categories, item.categoryId);
                return (
                  <div key={item.id} className="compact-row">
                    <GroceryIconBadge name={item.icon || category?.icon || "ShoppingBasket"} color={premiumCategoryColor(category)} size="xs" />
                    <span>{item.name}</span>
                    <b>{formatCurrency(itemTotal(item), true)}</b>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="CircleCheckBig" title="All grocery items purchased" message="Current month grocery list is fully purchased." />
          )}
        </article>

        <article className="panel dashboard-insights-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Insights</span>
              <h3>Grocery Notes</h3>
            </div>
          </header>
          <div className="insight-list">
            <p>
              <Sparkles size={16} />
              {topCategory ? `${topCategory.category.name} is the highest actual grocery spend this month.` : "Purchased items will reveal top grocery categories here."}
            </p>
            <p>
              <Sparkles size={16} />
              {currentRecord.pendingItems > 0 ? `${currentRecord.pendingItems} item${currentRecord.pendingItems === 1 ? "" : "s"} still need attention before month close.` : "This month grocery list is fully purchased."}
            </p>
            <p>
              <Sparkles size={16} />
              Master file has {activeMasterItems.length} reusable item{activeMasterItems.length === 1 ? "" : "s"} across {groceryCategories.length} categor{groceryCategories.length === 1 ? "y" : "ies"}.
            </p>
          </div>
        </article>
      </section>
    </div>
  );
}

function SummaryCard({ icon, label, value, detail, tone }: { icon: string; label: string; value: string; detail: string; tone: string }) {
  return (
    <article className={`summary-card summary-card--${tone}`}>
      <MotionLogo icon={icon} tone={tone} />
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function DashboardInsightChip({ icon, label, value, detail, tone }: { icon: string; label: string; value: string; detail: string; tone: string }) {
  return (
    <article className={`dashboard-insight-chip dashboard-insight-chip--${tone}`}>
      <MotionLogo icon={icon} tone={tone} />
      <span>
        <small>{label}</small>
        <b>{value}</b>
      </span>
      <em>{detail}</em>
    </article>
  );
}

function DashboardMotionScene({ completion, purchased, total, amount }: { completion: number; purchased: number; total: number; amount: number }) {
  return (
    <article className="panel dashboard-visual-panel">
      <header className="panel-header">
        <div>
          <span className="eyebrow">Rasoi live</span>
          <h3>Kitchen Flow</h3>
        </div>
        <span className="tiny-chip">{completion}% live</span>
      </header>
      <div className="dashboard-live-scene" style={{ "--visual-percent": completion, "--kitchen-image": `url(${rasoiKitchenFlow})` } as CSSProperties} aria-label="Animated monthly grocery planning scene">
        <div className="dashboard-live-glow" aria-hidden="true" />
        <div className="dashboard-live-steam" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="dashboard-live-meter" aria-hidden="true">
          <span />
        </div>
        <div className="dashboard-live-atmosphere" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="dashboard-live-badges" aria-hidden="true">
          <MotionLogo icon="Wheat" tone="gold" />
          <MotionLogo icon="ShoppingBasket" tone="forest" />
          <MotionLogo icon="CircleCheckBig" tone="sage" />
        </div>
        <div className="dashboard-live-stats">
          <strong>{purchased}/{total}</strong>
          <small>{formatCurrency(amount, true)}</small>
        </div>
      </div>
    </article>
  );
}

function MotionLogo({ icon, tone = "forest" }: { icon: string; tone?: string }) {
  return (
    <span className={`motion-logo motion-logo--${tone}`} aria-hidden="true">
      <AppIcon name={icon} size={19} strokeWidth={2.4} />
    </span>
  );
}

interface GroceriesScreenProps {
  data: AppData;
  monthKey: string;
  activeListId?: string;
  onMonthChange: (month: string) => void;
  onQuick: (mode: QuickMode) => void;
  onCreateList: (title: string, listType: GroceryListType) => void;
  onUpdateList: (id: string, patch: Partial<GroceryList>) => void;
  onDuplicateList: (id: string) => void;
  onDeleteList: (id: string) => void;
  onAddItem: (input: AddGroceryItemInput, force?: boolean) => void;
  onUpdateItem: (id: string, patch: Partial<GroceryItem>) => void;
  onDeleteItem: (id: string) => void;
  onDeleteItems: (ids: string[]) => void;
  onAddMasterItem: (input: MasterGroceryItemInput) => void;
  onUpdateMasterItem: (id: string, patch: Partial<MasterGroceryItem>) => void;
  onDeleteMasterItem: (id: string) => void;
  onAddMasterItems: (masterIds: string[], listId: string) => void;
  onAddCategory: (input: CategoryInput) => string | undefined;
  onUpdateCategory: (id: string, patch: Partial<Category>) => void;
  onDeleteCategory: (id: string) => void;
  onCarryForwardPreviousMonth: (targetMonthKey: string) => void;
  onCompleteList: (id: string) => void;
  onExport: () => void;
}

function GroceriesScreen({
  data,
  monthKey,
  activeListId,
  onMonthChange,
  onQuick,
  onCreateList,
  onUpdateList,
  onDuplicateList,
  onDeleteList,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onDeleteItems,
  onAddMasterItem,
  onUpdateMasterItem,
  onDeleteMasterItem,
  onAddMasterItems,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onCarryForwardPreviousMonth,
  onCompleteList,
  onExport,
}: GroceriesScreenProps) {
  const visibleLists = data.groceryLists.filter((list) => !list.archived);
  const groceryCategories = data.categories.filter((category) => category.type === "grocery" && !category.archived);
  const firstGroceryCategoryId = groceryCategories[0]?.id ?? "cat-grocery";
  const [selectedListId, setSelectedListId] = useState(activeListId ?? visibleLists[0]?.id ?? "");
  const [groceryTab, setGroceryTab] = useState<GroceryTab>("builder");
  const [itemCategoryId, setItemCategoryId] = useState(firstGroceryCategoryId);
  const [masterCategoryId, setMasterCategoryId] = useState(firstGroceryCategoryId);
  const [newCategoryIcon, setNewCategoryIcon] = useState<string>("ShoppingBasket");
  const [newCategoryColor, setNewCategoryColor] = useState("#EC6530");
  const [categoryBuilderQuery, setCategoryBuilderQuery] = useState("");
  const [categoryBuilderStatus, setCategoryBuilderStatus] = useState<"all" | "active" | "hidden">("all");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [masterQuery, setMasterQuery] = useState("");
  const [masterCategoryFilter, setMasterCategoryFilter] = useState("all");
  const [selectedMasterIds, setSelectedMasterIds] = useState<string[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const selectedList = visibleLists.find((list) => list.id === selectedListId) ?? visibleLists[0];
  const selectedItems = selectedList ? listItems(data, selectedList.id) : [];
  const allGroceryCategories = data.categories.filter((category) => category.type === "grocery");
  const filteredItems = selectedItems
    .filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
    .filter((item) => categoryFilter === "all" || item.categoryId === categoryFilter);
  const filteredItemGroups = groupItemsByGroceryCategory(
    filteredItems,
    allGroceryCategories,
    (a, b) => Number(a.purchased) - Number(b.purchased) || Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name),
  );
  const summary = groceryListSummary(selectedItems);
  const activeMasterItems = data.masterGroceryItems
    .filter((item) => item.active)
    .sort((a, b) => (
      compareCategoryThenName(a, b, allGroceryCategories) ||
      Number(b.favorite) - Number(a.favorite) ||
      b.usageCount - a.usageCount ||
      a.displayOrder - b.displayOrder
    ));
  const filteredMasterItems = activeMasterItems
    .filter((item) => item.name.toLowerCase().includes(masterQuery.toLowerCase()))
    .filter((item) => masterCategoryFilter === "all" || item.categoryId === masterCategoryFilter);
  const targetListItemNames = new Set(selectedItems.map((item) => itemNameKey(item.name)));
  const masterAlreadyAddedIds = new Set(activeMasterItems.filter((item) => targetListItemNames.has(itemNameKey(item.name))).map((item) => item.id));
  const availableFilteredMasterItems = filteredMasterItems.filter((item) => !masterAlreadyAddedIds.has(item.id));
  const filteredMasterGroups = groupItemsByGroceryCategory(
    filteredMasterItems,
    allGroceryCategories,
    (a, b) => Number(masterAlreadyAddedIds.has(a.id)) - Number(masterAlreadyAddedIds.has(b.id)) || Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name),
  );
  const masterFavoriteCount = activeMasterItems.filter((item) => item.favorite).length;
  const masterEstimate = activeMasterItems.reduce((total, item) => total + item.defaultQuantity * item.defaultPricePerUnit, 0);
  const masterCategoryCount = new Set(activeMasterItems.map((item) => item.categoryId)).size;
  const hiddenGroceryCategories = allGroceryCategories.filter((category) => category.archived);
  const categoryUsage = allGroceryCategories.reduce((usage, category) => {
    usage.set(category.id, {
      master: data.masterGroceryItems.filter((item) => item.active && item.categoryId === category.id).length,
      list: data.groceryItems.filter((item) => item.categoryId === category.id).length,
      expense: data.expenses.filter((expense) => expense.categoryId === category.id).length,
      bill: data.recurringBills.filter((bill) => bill.categoryId === category.id).length,
      budget: data.budgets.filter((budget) => Object.prototype.hasOwnProperty.call(budget.categoryBudgets, category.id)).length,
    });
    return usage;
  }, new Map<string, { master: number; list: number; expense: number; bill: number; budget: number }>());
  const filteredGroceryCategories = [...allGroceryCategories]
    .filter((category) => category.name.toLowerCase().includes(categoryBuilderQuery.toLowerCase()))
    .filter((category) => categoryBuilderStatus === "all" || (categoryBuilderStatus === "active" ? !category.archived : category.archived))
    .sort((a, b) => Number(a.archived) - Number(b.archived) || a.displayOrder - b.displayOrder);
  const selectedMasterItems = activeMasterItems.filter((item) => selectedMasterIds.includes(item.id) && !masterAlreadyAddedIds.has(item.id));
  const selectedMasterEstimate = selectedMasterItems.reduce((total, item) => total + item.defaultQuantity * item.defaultPricePerUnit, 0);
  const monthlyRecords = groceryMonthRecords(data);
  const currentRecord = groceryRecordForMonth(data, monthKey);
  const previousRecord = monthlyRecords.find((record) => record.monthKey === shiftMonthKey(monthKey, -1));
  const monthDifference = currentRecord.purchasedAmount - (previousRecord?.purchasedAmount ?? 0);
  const categoryRows = groceryCategoryRecords(data, monthKey);
  const topCategory = categoryRows[0];
  const groceryCompletion = Math.round(safePercent(currentRecord.purchasedItems, currentRecord.totalItems));
  const monthCompareValue = previousRecord ? `${monthDifference >= 0 ? "+" : "-"}${formatCurrency(Math.abs(monthDifference), true)}` : formatCurrency(currentRecord.purchasedAmount, true);
  const monthCompareDetail = previousRecord ? `Compared with ${monthLabel(previousRecord.monthKey)}` : "First recorded month";

  useEffect(() => {
    if (!selectedListId && visibleLists[0]) setSelectedListId(visibleLists[0].id);
  }, [selectedListId, visibleLists]);

  useEffect(() => {
    if (activeListId) setSelectedListId(activeListId);
  }, [activeListId]);

  useEffect(() => {
    const categoryIds = new Set(groceryCategories.map((category) => category.id));
    if (!categoryIds.has(itemCategoryId) && itemCategoryId !== firstGroceryCategoryId) setItemCategoryId(firstGroceryCategoryId);
    if (!categoryIds.has(masterCategoryId) && masterCategoryId !== firstGroceryCategoryId) setMasterCategoryId(firstGroceryCategoryId);
  }, [firstGroceryCategoryId, groceryCategories, itemCategoryId, masterCategoryId]);

  useEffect(() => {
    const visibleItemIds = new Set(selectedItems.map((item) => item.id));
    setSelectedItemIds((current) => {
      const next = current.filter((id) => visibleItemIds.has(id));
      return next.length === current.length ? current : next;
    });
  }, [selectedItems]);

  function submitList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onCreateList(valueOf(form, "title"), valueOf(form, "listType") as GroceryListType);
    event.currentTarget.reset();
  }

  function submitItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedList) return;
    const form = new FormData(event.currentTarget);
    const name = valueOf(form, "name");
    const categoryId = valueOf(form, "categoryId") || itemCategoryId || firstGroceryCategoryId;
    const selectedIcon = valueOf(form, "icon");
    onAddItem({
      listId: selectedList.id,
      name,
      categoryId,
      icon: normalizeGroceryIcon(name, categoryId, selectedIcon, data.categories),
      quantity: numberOf(form, "quantity", 1),
      unit: valueOf(form, "unit") as GroceryUnit,
      pricePerUnit: numberOf(form, "pricePerUnit", 0),
      actualPricePerUnit: numberOf(form, "actualPricePerUnit", numberOf(form, "pricePerUnit", 0)),
      priority: valueOf(form, "priority") as Priority,
      notes: valueOf(form, "notes"),
      favorite: Boolean(form.get("favorite")),
      saveToMaster: Boolean(form.get("saveToMaster")),
    });
    event.currentTarget.reset();
  }

  function submitMasterItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = valueOf(form, "masterName");
    const categoryId = valueOf(form, "masterCategoryId") || masterCategoryId || firstGroceryCategoryId;
    const selectedIcon = valueOf(form, "masterIcon");
    onAddMasterItem({
      name,
      categoryId,
      icon: normalizeGroceryIcon(name, categoryId, selectedIcon, data.categories),
      defaultQuantity: numberOf(form, "masterQuantity", 1),
      defaultUnit: valueOf(form, "masterUnit") as GroceryUnit,
      defaultPricePerUnit: numberOf(form, "masterPricePerUnit", 0),
      defaultActualPricePerUnit: numberOf(form, "masterActualPricePerUnit", numberOf(form, "masterPricePerUnit", 0)),
      priority: valueOf(form, "masterPriority") as Priority,
      notes: valueOf(form, "masterNotes"),
      favorite: Boolean(form.get("masterFavorite")),
    });
    event.currentTarget.reset();
  }

  function submitGroceryCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = onAddCategory({
      name: valueOf(form, "categoryName"),
      type: "grocery",
      icon: newCategoryIcon,
      color: newCategoryColor,
    });
    if (id) {
      setItemCategoryId(id);
      setMasterCategoryId(id);
    }
    setNewCategoryIcon("ShoppingBasket");
    setNewCategoryColor("#EC6530");
    event.currentTarget.reset();
  }

  function toggleItemSelection(id: string) {
    setSelectedItemIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  function toggleMasterSelection(id: string) {
    if (masterAlreadyAddedIds.has(id)) return;
    setSelectedMasterIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  function selectVisibleMasterItems() {
    setSelectedMasterIds(availableFilteredMasterItems.map((item) => item.id));
  }

  function selectMasterGroupItems(items: MasterGroceryItem[]) {
    const availableIds = items.filter((item) => !masterAlreadyAddedIds.has(item.id)).map((item) => item.id);
    if (!availableIds.length) return;
    setSelectedMasterIds((current) => Array.from(new Set([...current, ...availableIds])));
  }

  function addMasterGroupItems(items: MasterGroceryItem[], listId: string) {
    const availableIds = items.filter((item) => !masterAlreadyAddedIds.has(item.id)).map((item) => item.id);
    if (!availableIds.length) return;
    onAddMasterItems(availableIds, listId);
  }

  function selectItemGroupItems(items: GroceryItem[]) {
    if (!items.length) return;
    setSelectedItemIds((current) => Array.from(new Set([...current, ...items.map((item) => item.id)])));
  }

  function addSelectedMasterItems(listId: string) {
    if (!selectedMasterItems.length) return;
    onAddMasterItems(selectedMasterItems.map((item) => item.id), listId);
    setSelectedMasterIds([]);
  }

  return (
    <div className="screen">
      <section className="section-head">
        <div>
          <span className="eyebrow">{monthLabel(monthKey)}</span>
          <h2>Grocery</h2>
        </div>
        <div className="head-actions">
          <button type="button" className="secondary-button" onClick={onExport}>
            <FileText size={18} />
            Export
          </button>
          <button type="button" className="primary-button" onClick={() => onQuick("grocery")}>
            <Plus size={18} />
            Quick Add
          </button>
        </div>
      </section>

      <section className="summary-grid grocery-record-summary grocery-workspace-summary">
        <SummaryCard icon="ReceiptIndianRupee" label="Month Grocery Spend" value={formatCurrency(currentRecord.purchasedAmount, true)} detail={`${currentRecord.purchasedItems} purchased items`} tone="forest" />
        <SummaryCard icon="ShoppingBasket" label="Estimated Total" value={formatCurrency(currentRecord.estimatedTotal, true)} detail={`${currentRecord.totalItems} list items`} tone="gold" />
        <SummaryCard icon="CircleCheckBig" label="Purchased" value={`${currentRecord.purchasedItems}/${currentRecord.totalItems}`} detail={`${groceryCompletion}% completed`} tone="sage" />
        <SummaryCard icon="PackageOpen" label="Pending Value" value={formatCurrency(currentRecord.pendingAmount, true)} detail={`${currentRecord.pendingItems} pending items`} tone="coral" />
      </section>

      <section className="dashboard-insight-strip grocery-insight-strip" aria-label="Grocery month insights">
        <DashboardInsightChip
          icon="ChartNoAxesCombined"
          label="Top Category"
          value={topCategory ? formatCurrency(topCategory.purchasedAmount, true) : formatCurrency(0, true)}
          detail={topCategory?.category.name ?? "No purchases yet"}
          tone="mint"
        />
        <DashboardInsightChip icon="TrendingUp" label="Vs Last Month" value={monthCompareValue} detail={monthCompareDetail} tone={monthDifference > 0 ? "coral" : "sage"} />
        <div className="grocery-focus-chip">
          <MotionLogo icon="ListPlus" tone="gold" />
          <span>
            <small>Builder Focus</small>
            <b>{selectedList?.title ?? "No active list"}</b>
          </span>
          <em>{selectedList ? `${summary.totalItems} items | ${formatCurrency(summary.pendingAmount, true)} pending` : "Create a list to start planning"}</em>
        </div>
      </section>

      <section className="grocery-tabs" aria-label="Grocery workspace">
        <button type="button" className={groceryTab === "builder" ? "is-active" : ""} onClick={() => setGroceryTab("builder")}>
          <AppIcon name="ShoppingBasket" size={18} />
          List Builder
        </button>
        <button type="button" className={groceryTab === "master" ? "is-active" : ""} onClick={() => setGroceryTab("master")}>
          <AppIcon name="ListPlus" size={18} />
          Master File
        </button>
        <button type="button" className={groceryTab === "categories" ? "is-active" : ""} onClick={() => setGroceryTab("categories")}>
          <AppIcon name="Tags" size={18} />
          Category Builder
        </button>
      </section>

      {groceryTab === "builder" ? (
        <section className="summary-strip grocery-builder-summary-strip">
          <SummaryPill label="Total" value={String(summary.totalItems)} />
          <SummaryPill label="Purchased" value={String(summary.purchasedItems)} />
          <SummaryPill label="Pending" value={String(summary.pendingItems)} />
          <SummaryPill label="Estimate" value={formatCurrency(summary.estimatedTotal, true)} />
          <SummaryPill label="Actual" value={formatCurrency(summary.actualTotal, true)} />
          <SummaryPill label="Remaining" value={formatCurrency(summary.pendingAmount, true)} />
        </section>
      ) : groceryTab === "master" ? (
        <section className="summary-strip summary-strip--compact">
          <SummaryPill label="Master Items" value={String(activeMasterItems.length)} />
          <SummaryPill label="Favorites" value={String(masterFavoriteCount)} />
          <SummaryPill label="Categories" value={String(masterCategoryCount)} />
          <SummaryPill label="Full Estimate" value={formatCurrency(masterEstimate, true)} />
        </section>
      ) : (
        <section className="summary-strip summary-strip--compact">
          <SummaryPill label="Active" value={String(groceryCategories.length)} />
          <SummaryPill label="Hidden" value={String(hiddenGroceryCategories.length)} />
          <SummaryPill label="Master Items" value={String(data.masterGroceryItems.filter((item) => item.active).length)} />
          <SummaryPill label="List Items" value={String(data.groceryItems.length)} />
        </section>
      )}

      {groceryTab === "builder" ? (
      <section className="two-column grocery-builder-layout">
        <aside className="panel list-manager">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Lists</span>
              <h3>Plans</h3>
            </div>
          </header>
          <form className="compact-form" onSubmit={submitList}>
            <input name="title" placeholder="List name" required />
            <select name="listType" defaultValue="Monthly">
              <option>Monthly</option>
              <option>Weekly</option>
              <option>Festival</option>
              <option>Custom</option>
            </select>
            <button type="submit" className="primary-button">
              <Plus size={16} />
              Create
            </button>
          </form>
          <button type="button" className="secondary-button carry-button" onClick={() => onCarryForwardPreviousMonth(monthKey)}>
            <AppIcon name="CopyPlus" size={16} />
            Carry Forward Previous Month
          </button>
          <div className="stack-list">
            {visibleLists.map((list) => (
              <button
                type="button"
                key={list.id}
                className={`list-card ${selectedList?.id === list.id ? "is-active" : ""}`}
                onClick={() => setSelectedListId(list.id)}
              >
                <span>
                  <b>{list.title}</b>
                  <small>{list.listType} | {monthLabel(list.monthKey)}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          <div className="monthly-records">
            <div className="mini-section-head">
              <span className="eyebrow">Records</span>
              <b>Monthwise Purchases</b>
            </div>
            {monthlyRecords.map((record) => (
              <button
                type="button"
                key={record.monthKey}
                className={`record-card ${record.monthKey === monthKey ? "is-active" : ""}`}
                onClick={() => {
                  onMonthChange(record.monthKey);
                  if (record.firstListId) setSelectedListId(record.firstListId);
                }}
              >
                <span>
                  <b>{monthLabel(record.monthKey)}</b>
                  <small>{record.lists} list{record.lists === 1 ? "" : "s"} | {record.purchasedItems}/{record.totalItems} bought</small>
                </span>
                <strong>{formatCurrency(record.purchasedAmount, true)}</strong>
              </button>
            ))}
          </div>
        </aside>

        <section className="panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Items</span>
              <h3>{selectedList?.title ?? "No grocery list"}</h3>
            </div>
            {selectedList ? (
              <div className="inline-actions">
                <button type="button" className="small-button" onClick={() => onDuplicateList(selectedList.id)}>
                  Duplicate
                </button>
                <button type="button" className="small-button" onClick={() => onUpdateList(selectedList.id, { archived: true })}>
                  Archive
                </button>
                <button type="button" className="danger-button" onClick={() => onDeleteList(selectedList.id)}>
                  Delete
                </button>
              </div>
            ) : null}
          </header>

          {selectedList ? (
            <>
              <div className="master-quick-panel">
                <div className="master-file-summary">
                  <AppIcon name="ListPlus" size={16} />
                  <span>
                    <b>Master File</b>
                    <small>{selectedMasterItems.length} selected | {activeMasterItems.length - masterAlreadyAddedIds.size} available</small>
                  </span>
                </div>
                <button
                  type="button"
                  className="primary-button"
                  disabled={!selectedMasterItems.length}
                  onClick={() => addSelectedMasterItems(selectedList.id)}
                >
                  <AppIcon name="CopyPlus" size={16} />
                  Add Selected
                </button>
                <button type="button" className="secondary-button" onClick={() => setGroceryTab("master")}>
                  Select Items
                </button>
              </div>

              <form className="item-form" onSubmit={submitItem}>
                <input name="name" placeholder="Item name" list="master-grocery-options" required />
                <datalist id="master-grocery-options">
                  {activeMasterItems.map((item) => <option key={item.id} value={item.name} />)}
                </datalist>
                <select name="categoryId" value={itemCategoryId} onChange={(event) => setItemCategoryId(event.currentTarget.value)}>
                  {groceryCategories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <select name="icon" defaultValue="">
                  <option value="">Auto icon</option>
                  {groceryIconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                </select>
                <input name="quantity" type="number" min="0.01" step="0.01" defaultValue="1" />
                <select name="unit" defaultValue="Packet">
                  {groceryUnits.map((unit) => <option key={unit}>{unit}</option>)}
                </select>
                <input name="pricePerUnit" type="number" min="0" step="0.01" placeholder="Estimate" />
                <input name="actualPricePerUnit" type="number" min="0" step="0.01" placeholder="Actual" />
                <select name="priority" defaultValue="Normal">
                  <option>High</option>
                  <option>Normal</option>
                  <option>Low</option>
                </select>
                <input name="notes" placeholder="Notes" />
                <label className="check-field">
                  <input type="checkbox" name="favorite" />
                  Favorite
                </label>
                <label className="check-field">
                  <input type="checkbox" name="saveToMaster" />
                  Save to Master
                </label>
                <button type="submit" className="primary-button">
                  <Plus size={16} />
                  Add
                </button>
              </form>

              <div className="filter-row">
                <label>
                  <Search size={16} />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search items" />
                </label>
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="all">All categories</option>
                  {groceryCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
                <button type="button" className="secondary-button" onClick={() => onCompleteList(selectedList.id)}>
                  <ReceiptIndianRupeeIcon />
                  Create Expense
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={!selectedItems.length || selectedItemIds.length === selectedItems.length}
                  onClick={() => setSelectedItemIds(selectedItems.map((item) => item.id))}
                >
                  <Check size={16} />
                  Select All
                </button>
                <button type="button" className="secondary-button" disabled={!selectedItemIds.length} onClick={() => setSelectedItemIds([])}>
                  <X size={16} />
                  Clear Selection
                </button>
                <button type="button" className="danger-button" disabled={!selectedItemIds.length} onClick={() => onDeleteItems(selectedItemIds)}>
                  <X size={16} />
                  Delete Selected
                </button>
                <button type="button" className="danger-button" disabled={!selectedItems.length} onClick={() => onDeleteItems(selectedItems.map((item) => item.id))}>
                  <X size={16} />
                  Delete All Items
                </button>
              </div>

              {filteredItems.length ? (
                <div className="data-table grocery-table">
                  <div className="table-head">
                    <span>Item</span>
                    <span>Qty</span>
                  <span>Estimate / Actual</span>
                  <span>Status</span>
                  <span>Actions</span>
                </div>
                  {filteredItemGroups.map((group) => {
                    const category = group.category;
                    const purchasedCount = group.items.filter((item) => item.purchased).length;
                    const groupEstimate = group.items.reduce((total, item) => total + itemTotal(item), 0);
                    const groupActual = group.items.reduce((total, item) => total + itemActualTotal(item), 0);
                    return (
                      <section className="category-group-section" key={group.key}>
                        <div className="category-group-header">
                          <span className="category-group-header__title">
                            <GroceryIconBadge name={category?.icon || "ShoppingBasket"} color={premiumCategoryColor(category)} size="sm" />
                            <span>
                              <b>{category?.name ?? "Other"}</b>
                              <small>{group.items.length} item{group.items.length === 1 ? "" : "s"} | {purchasedCount} purchased</small>
                            </span>
                          </span>
                          <span className="category-group-actions">
                            <strong>{formatCurrency(groupEstimate, true)} / {formatCurrency(groupActual, true)}</strong>
                            <button
                              type="button"
                              className="small-button"
                              disabled={group.items.every((item) => selectedItemIds.includes(item.id))}
                              onClick={() => selectItemGroupItems(group.items)}
                            >
                              Select group
                            </button>
                          </span>
                        </div>
                        {group.items.map((item) => {
                          const rowCategory = categoryById(data.categories, item.categoryId);
                          return (
                            <div className={`table-row ${item.purchased ? "is-muted" : ""}`} key={item.id}>
                              <span className="item-title">
                                <input type="checkbox" checked={selectedItemIds.includes(item.id)} onChange={() => toggleItemSelection(item.id)} aria-label={`Select ${item.name}`} />
                                <GroceryIconBadge name={item.icon || rowCategory?.icon || "ShoppingBasket"} color={premiumCategoryColor(rowCategory)} />
                                <span>
                                  <input
                                    defaultValue={item.name}
                                    aria-label="Item name"
                                    onBlur={(event) => {
                                      const name = event.currentTarget.value.trim();
                                      if (name && name !== item.name) onUpdateItem(item.id, { name: titleCase(name) });
                                    }}
                                  />
                                  <small>{rowCategory?.name ?? "Other"} | {item.priority}</small>
                                </span>
                              </span>
                              <span className="mini-edit-row">
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  defaultValue={item.quantity}
                                  aria-label="Quantity"
                                  onBlur={(event) => onUpdateItem(item.id, { quantity: Math.max(0.01, Number(event.currentTarget.value) || 1) })}
                                />
                                <select value={item.unit} onChange={(event) => onUpdateItem(item.id, { unit: event.currentTarget.value as GroceryUnit })}>
                                  {groceryUnits.map((unit) => <option key={unit}>{unit}</option>)}
                                </select>
                              </span>
                              <span className="price-edit-row">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={item.pricePerUnit}
                                  aria-label="Estimate price"
                                  onBlur={(event) => onUpdateItem(item.id, { pricePerUnit: Math.max(0, Number(event.currentTarget.value) || 0) })}
                                />
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={item.actualPricePerUnit}
                                  aria-label="Actual price"
                                  onBlur={(event) => onUpdateItem(item.id, { actualPricePerUnit: Math.max(0, Number(event.currentTarget.value) || 0) })}
                                />
                                <small>{formatCurrency(itemTotal(item), true)} / {formatCurrency(item.quantity * item.actualPricePerUnit, true)}</small>
                              </span>
                              <span>
                                <button type="button" className={`tiny-chip ${item.purchased ? "tiny-chip--good" : ""}`} onClick={() => onUpdateItem(item.id, { purchased: !item.purchased })}>
                                  {item.purchased ? "Purchased" : "Pending"}
                                </button>
                              </span>
                              <span className="row-actions">
                                <button type="button" className="icon-button" aria-label="Favorite item" onClick={() => onUpdateItem(item.id, { favorite: !item.favorite })}>
                                  <AppIcon name={item.favorite ? "Star" : "StarOff"} size={16} />
                                </button>
                                <button type="button" className="icon-button danger-icon" aria-label="Delete item" onClick={() => onDeleteItem(item.id)}>
                                  <X size={16} />
                                </button>
                              </span>
                            </div>
                          );
                        })}
                      </section>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon="ShoppingBasket" title="No grocery items" message="Add items with quantity and estimated price." actionLabel="Quick Add" onAction={() => onQuick("grocery")} />
              )}
            </>
          ) : (
            <EmptyState icon="ListPlus" title="No active list" message="Create a monthly, weekly, festival, or custom grocery list." actionLabel="Create List" onAction={() => onQuick("list")} />
          )}
        </section>
      </section>
      ) : groceryTab === "master" ? (
        <section className="panel master-file-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Master file</span>
              <h3>Single Default Master File</h3>
            </div>
          </header>

          <div className="master-file-layout">
            <aside className="master-list-panel">
              <div className="mini-section-head">
                <span className="eyebrow">Default source</span>
                <b>One Master File</b>
              </div>
              <label className="target-list-select">
                <span>Target List</span>
                <select value={selectedList?.id ?? ""} onChange={(event) => setSelectedListId(event.currentTarget.value)}>
                  {visibleLists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.title} | {monthLabel(list.monthKey)}
                    </option>
                  ))}
                </select>
              </label>
              <article className="master-file-card">
                <div className="master-file-card__head">
                  <AppIcon name="ListPlus" size={18} />
                  <span>
                    <b>Master File</b>
                    <small>
                      {selectedMasterItems.length} selected of {activeMasterItems.length} | {formatCurrency(selectedMasterEstimate, true)}
                      {selectedList ? ` | ${masterAlreadyAddedIds.size} already added` : ""}
                    </small>
                  </span>
                </div>
                <div className="master-file-card__actions">
                  <button type="button" className="secondary-button" disabled={!availableFilteredMasterItems.length} onClick={selectVisibleMasterItems}>
                    Select Visible
                  </button>
                  <button type="button" className="secondary-button" disabled={!selectedMasterIds.length} onClick={() => setSelectedMasterIds([])}>
                    Clear
                  </button>
                </div>
                {selectedList ? (
                  <button
                    type="button"
                    className="primary-button"
                    disabled={!selectedMasterItems.length}
                    onClick={() => addSelectedMasterItems(selectedList.id)}
                  >
                    <AppIcon name="CopyPlus" size={16} />
                    Add Selected to Target
                  </button>
                ) : null}
              </article>
              {selectedMasterItems.length ? (
                <div className="selected-template-items">
                  {selectedMasterItems.map((item) => {
                    const category = categoryById(data.categories, item.categoryId);
                    return (
                      <span key={item.id}>
                        <GroceryIconBadge name={item.icon || category?.icon || "ShoppingBasket"} color={premiumCategoryColor(category)} size="xs" />
                        {item.name}
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </aside>

            <section className="master-items-panel">
              <form className="master-form" onSubmit={submitMasterItem}>
                <input name="masterName" placeholder="Master item" required />
                <select name="masterCategoryId" value={masterCategoryId} onChange={(event) => setMasterCategoryId(event.currentTarget.value)}>
                  {groceryCategories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <select name="masterIcon" defaultValue="">
                  <option value="">Auto icon</option>
                  {groceryIconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                </select>
                <input name="masterQuantity" type="number" min="0.01" step="0.01" defaultValue="1" />
                <select name="masterUnit" defaultValue="Packet">
                  {groceryUnits.map((unit) => <option key={unit}>{unit}</option>)}
                </select>
                <input name="masterPricePerUnit" type="number" min="0" step="0.01" placeholder="Estimate" />
                <input name="masterActualPricePerUnit" type="number" min="0" step="0.01" placeholder="Actual" />
                <select name="masterPriority" defaultValue="Normal">
                  <option>High</option>
                  <option>Normal</option>
                  <option>Low</option>
                </select>
                <input name="masterNotes" placeholder="Notes" />
                <label className="check-field">
                  <input type="checkbox" name="masterFavorite" />
                  Favorite
                </label>
                <button type="submit" className="primary-button">
                  <Plus size={16} />
                  Save Master
                </button>
              </form>

              <div className="master-toolbar master-toolbar--standalone">
                <label>
                  <Search size={16} />
                  <input value={masterQuery} onChange={(event) => setMasterQuery(event.target.value)} placeholder="Search master file" />
                </label>
                <select value={masterCategoryFilter} onChange={(event) => setMasterCategoryFilter(event.target.value)}>
                  <option value="all">All master categories</option>
                  {groceryCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>

              {filteredMasterItems.length ? (
                <div className="master-row-list">
                  {filteredMasterGroups.map((group) => {
                    const category = group.category;
                    const addedCount = group.items.filter((master) => masterAlreadyAddedIds.has(master.id)).length;
                    const availableCount = group.items.length - addedCount;
                    const groupEstimate = group.items.reduce((total, master) => total + master.defaultQuantity * master.defaultPricePerUnit, 0);
                    return (
                      <section className="category-group-section master-category-section" key={group.key}>
                        <div className="category-group-header">
                          <span className="category-group-header__title">
                            <GroceryIconBadge name={category?.icon || "ShoppingBasket"} color={premiumCategoryColor(category)} size="sm" />
                            <span>
                              <b>{category?.name ?? "Other"}</b>
                              <small>{availableCount} available | {addedCount} added</small>
                            </span>
                          </span>
                          <span className="category-group-actions">
                            <strong>{formatCurrency(groupEstimate, true)}</strong>
                            <button
                              type="button"
                              className="small-button"
                              disabled={!availableCount}
                              onClick={() => selectMasterGroupItems(group.items)}
                            >
                              Select available
                            </button>
                            {selectedList ? (
                              <button
                                type="button"
                                className="primary-button"
                                disabled={!availableCount}
                                onClick={() => addMasterGroupItems(group.items, selectedList.id)}
                              >
                                Add group
                              </button>
                            ) : null}
                          </span>
                        </div>
                        {group.items.map((master) => {
                          const rowCategory = categoryById(data.categories, master.categoryId);
                          const alreadyAdded = masterAlreadyAddedIds.has(master.id);
                          const selected = selectedMasterIds.includes(master.id) && !alreadyAdded;
                          return (
                            <article className={`master-row ${selected ? "is-selected" : ""} ${alreadyAdded ? "is-already-added" : ""}`} key={master.id}>
                              <label className="master-row__title">
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  disabled={alreadyAdded}
                                  onChange={() => toggleMasterSelection(master.id)}
                                  aria-label={`Select ${master.name}`}
                                />
                                <GroceryIconBadge name={master.icon || rowCategory?.icon || "ShoppingBasket"} color={premiumCategoryColor(rowCategory)} />
                                <input
                                  defaultValue={master.name}
                                  aria-label="Master item name"
                                  onBlur={(event) => {
                                    const name = event.currentTarget.value.trim();
                                    if (name && name !== master.name) onUpdateMasterItem(master.id, { name: titleCase(name) });
                                  }}
                                />
                              </label>
                              <select value={master.categoryId} onChange={(event) => onUpdateMasterItem(master.id, { categoryId: event.currentTarget.value, icon: groceryIconForName(master.name, event.currentTarget.value, data.categories) })}>
                                {groceryCategories.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                              </select>
                              <select value={master.icon} onChange={(event) => onUpdateMasterItem(master.id, { icon: event.currentTarget.value })}>
                                {groceryIconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                              </select>
                              <span className="mini-edit-row">
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  defaultValue={master.defaultQuantity}
                                  aria-label="Default quantity"
                                  onBlur={(event) => onUpdateMasterItem(master.id, { defaultQuantity: Math.max(0.01, Number(event.currentTarget.value) || 1) })}
                                />
                                <select value={master.defaultUnit} onChange={(event) => onUpdateMasterItem(master.id, { defaultUnit: event.currentTarget.value as GroceryUnit })}>
                                  {groceryUnits.map((unit) => <option key={unit}>{unit}</option>)}
                                </select>
                              </span>
                              <span className="price-edit-row">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={master.defaultPricePerUnit}
                                  aria-label="Default estimate price"
                                  onBlur={(event) => onUpdateMasterItem(master.id, { defaultPricePerUnit: Math.max(0, Number(event.currentTarget.value) || 0) })}
                                />
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={master.defaultActualPricePerUnit}
                                  aria-label="Default actual price"
                                  onBlur={(event) => onUpdateMasterItem(master.id, { defaultActualPricePerUnit: Math.max(0, Number(event.currentTarget.value) || 0) })}
                                />
                              </span>
                              <span className="row-actions">
                                {alreadyAdded ? (
                                  <span className="master-added-badge">
                                    <Check size={14} />
                                    Added
                                  </span>
                                ) : selectedList ? (
                                  <button type="button" className="icon-button" aria-label="Add master item to active list" onClick={() => onAddMasterItems([master.id], selectedList.id)}>
                                    <Plus size={16} />
                                  </button>
                                ) : null}
                                <button type="button" className="icon-button" aria-label="Favorite master item" onClick={() => onUpdateMasterItem(master.id, { favorite: !master.favorite })}>
                                  <AppIcon name={master.favorite ? "Star" : "StarOff"} size={16} />
                                </button>
                                <button type="button" className="icon-button danger-icon" aria-label="Remove master item" onClick={() => onDeleteMasterItem(master.id)}>
                                  <X size={16} />
                                </button>
                              </span>
                            </article>
                          );
                        })}
                      </section>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon="ListPlus" title="No master items" message="Add a master grocery item to reuse it in monthly lists." />
              )}
            </section>
          </div>
        </section>
      ) : (
        <section className="panel category-builder-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Category Builder</span>
              <h3>Grocery Categories</h3>
            </div>
          </header>

          <form className="category-builder-form" onSubmit={submitGroceryCategory}>
            <input name="categoryName" placeholder="Category name" required />
            <select value={newCategoryIcon} onChange={(event) => setNewCategoryIcon(event.currentTarget.value)}>
              {groceryIconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
            </select>
            <div className="category-color-row" aria-label="Category color">
              {quickCategoryColors.map((color) => (
                <button
                  type="button"
                  key={color}
                  className={newCategoryColor === color ? "is-active" : ""}
                  style={{ "--swatch": color } as CSSProperties}
                  aria-label={`Use color ${color}`}
                  onClick={() => setNewCategoryColor(color)}
                />
              ))}
              <input type="color" value={newCategoryColor} onChange={(event) => setNewCategoryColor(event.currentTarget.value)} aria-label="Custom category color" />
            </div>
            <button type="submit" className="primary-button">
              <Plus size={16} />
              Add Category
            </button>
          </form>

          <div className="category-builder-tools">
            <label>
              <Search size={16} />
              <input value={categoryBuilderQuery} onChange={(event) => setCategoryBuilderQuery(event.currentTarget.value)} placeholder="Search categories" />
            </label>
            <select value={categoryBuilderStatus} onChange={(event) => setCategoryBuilderStatus(event.currentTarget.value as "all" | "active" | "hidden")}>
              <option value="all">All categories</option>
              <option value="active">Active only</option>
              <option value="hidden">Hidden only</option>
            </select>
          </div>

          <div className="category-builder-grid">
            {filteredGroceryCategories.length ? (
              filteredGroceryCategories.map((category) => {
                const usage = categoryUsage.get(category.id) ?? { master: 0, list: 0, expense: 0, bill: 0, budget: 0 };
                const referenceCount = usage.master + usage.list + usage.expense + usage.bill + usage.budget;
                const isLastActive = !category.archived && groceryCategories.length <= 1;
                const canDelete = referenceCount === 0 && !isLastActive;
                return (
                  <article className={`category-builder-card ${category.archived ? "is-muted" : ""}`} key={category.id}>
                    <div className="category-builder-card__top">
                      <div className="category-builder-card__preview">
                        <GroceryIconBadge name={category.icon || "Circle"} color={premiumCategoryColor(category)} size="lg" />
                        <span>
                          <b>{category.name}</b>
                          <small>{usage.master} master | {usage.list} list | {usage.expense + usage.bill + usage.budget} records</small>
                        </span>
                      </div>
                      <span className={`tiny-chip ${category.archived ? "tiny-chip--warning" : "tiny-chip--good"}`}>
                        {category.archived ? "Hidden" : "Active"}
                      </span>
                    </div>
                    <div className="category-builder-card__fields">
                      <label>
                        <span>Name</span>
                        <input
                          defaultValue={category.name}
                          aria-label="Category name"
                          onBlur={(event) => {
                            const name = event.currentTarget.value.trim();
                            if (name && name !== category.name) onUpdateCategory(category.id, { name: titleCase(name) });
                          }}
                        />
                      </label>
                      <label>
                        <span>Icon</span>
                        <select value={category.icon} onChange={(event) => onUpdateCategory(category.id, { icon: event.currentTarget.value })}>
                          {groceryIconOptionsWithCurrent(category.icon).map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                        </select>
                      </label>
                    </div>
                    <div className="category-builder-card__footer">
                      <label className="category-builder-card__colors">
                        <span>Color</span>
                        <div className="category-color-row" aria-label={`${category.name} color`}>
                          {quickCategoryColors.map((color) => (
                            <button
                              type="button"
                              key={color}
                              className={category.color === color ? "is-active" : ""}
                              style={{ "--swatch": color } as CSSProperties}
                              aria-label={`Use color ${color}`}
                              onClick={() => onUpdateCategory(category.id, { color })}
                            />
                          ))}
                          <input type="color" value={category.color} onChange={(event) => onUpdateCategory(category.id, { color: event.currentTarget.value })} aria-label={`${category.name} custom color`} />
                        </div>
                      </label>
                      <div className="category-builder-card__actions">
                        {category.archived ? (
                          <button type="button" className="secondary-button" onClick={() => onUpdateCategory(category.id, { archived: false })}>
                            Restore
                          </button>
                        ) : (
                          <button type="button" className="secondary-button" disabled={isLastActive} onClick={() => onUpdateCategory(category.id, { archived: true })}>
                            Hide
                          </button>
                        )}
                        <button type="button" className="danger-button" disabled={!canDelete} onClick={() => onDeleteCategory(category.id)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <EmptyState icon="SearchX" title="No categories found" message="Try another search or filter." />
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function ReceiptIndianRupeeIcon() {
  return <AppIcon name="ReceiptIndianRupee" size={16} />;
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary-pill">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

interface ExpensesScreenProps {
  data: AppData;
  monthKey: string;
  onMonthChange: (month: string) => void;
  onOpenGrocery: () => void;
  exportBusy: boolean;
  onExportPdf: () => void;
  onExportExcel: () => void;
}

function ExpensesScreen({
  data,
  monthKey,
  onMonthChange,
  onOpenGrocery,
  exportBusy,
  onExportPdf,
  onExportExcel,
}: ExpensesScreenProps) {
  const monthlyRecords = groceryMonthRecords(data);
  const currentRecord = groceryRecordForMonth(data, monthKey);
  const previousRecord = monthlyRecords.find((record) => record.monthKey === shiftMonthKey(monthKey, -1));
  const monthDifference = currentRecord.purchasedAmount - (previousRecord?.purchasedAmount ?? 0);
  const categoryRows = groceryCategoryRecords(data, monthKey);
  const topCategory = categoryRows[0];
  const plannerCompletion = Math.round(safePercent(currentRecord.purchasedItems, currentRecord.totalItems));
  const topPendingCategory = [...categoryRows]
    .filter((row) => row.pendingAmount > 0)
    .sort((a, b) => b.pendingAmount - a.pendingAmount)[0];
  const purchasedGroceryItems = groceryItemsForMonth(data, monthKey)
    .filter((item) => item.purchased)
    .sort((a, b) => compareCategoryThenName(a, b, data.categories));
  const monthCompareValue = previousRecord ? `${monthDifference >= 0 ? "+" : "-"}${formatCurrency(Math.abs(monthDifference), true)}` : formatCurrency(currentRecord.purchasedAmount, true);
  const monthCompareDetail = previousRecord ? `Compared with ${monthLabel(previousRecord.monthKey)}` : "First recorded month";

  return (
    <div className="screen">
      <section className="section-head">
        <div>
          <span className="eyebrow">{monthLabel(monthKey)}</span>
          <h2>Grocery Expense Records</h2>
        </div>
        <div className="head-actions">
          <label className="month-control">
            <CalendarDays size={16} />
            <input type="month" value={monthKey} onChange={(event) => onMonthChange(event.target.value || getMonthKey())} />
          </label>
          <button type="button" className="secondary-button" onClick={onExportPdf} disabled={exportBusy || currentRecord.purchasedItems === 0}>
            <FileText size={17} />
            PDF
          </button>
          <button type="button" className="secondary-button" onClick={onExportExcel} disabled={exportBusy || currentRecord.purchasedItems === 0}>
            <FileSpreadsheet size={17} />
            Excel
          </button>
          <button type="button" className="primary-button" onClick={onOpenGrocery}>
            <AppIcon name="ShoppingBasket" size={18} />
            Open Grocery
          </button>
        </div>
      </section>

      <section className="summary-grid grocery-record-summary">
        <SummaryCard icon="ReceiptIndianRupee" label="Month Grocery Spend" value={formatCurrency(currentRecord.purchasedAmount, true)} detail={`${currentRecord.purchasedItems} purchased items`} tone="forest" />
        <SummaryCard icon="ShoppingBasket" label="Estimated Total" value={formatCurrency(currentRecord.estimatedTotal, true)} detail={`${currentRecord.totalItems} list items`} tone="gold" />
        <SummaryCard icon="CircleCheckBig" label="Purchased" value={`${currentRecord.purchasedItems}/${currentRecord.totalItems}`} detail={`${plannerCompletion}% completed`} tone="sage" />
        <SummaryCard icon="PackageOpen" label="Pending Value" value={formatCurrency(currentRecord.pendingAmount, true)} detail={`${currentRecord.pendingItems} pending items`} tone="coral" />
      </section>

      <section className="dashboard-insight-strip grocery-record-insight-strip" aria-label="Grocery record insights">
        <DashboardInsightChip
          icon="ChartNoAxesCombined"
          label="Top Category"
          value={topCategory ? formatCurrency(topCategory.purchasedAmount, true) : formatCurrency(0, true)}
          detail={topCategory?.category.name ?? "No purchases yet"}
          tone="mint"
        />
        <DashboardInsightChip icon="TrendingUp" label="Vs Last Month" value={monthCompareValue} detail={monthCompareDetail} tone={monthDifference > 0 ? "coral" : "sage"} />
        <div className="grocery-focus-chip grocery-record-export-chip">
          <MotionLogo icon="FileText" tone="gold" />
          <span>
            <small>Export Scope</small>
            <b>{monthLabel(monthKey)}</b>
          </span>
          <em>{purchasedGroceryItems.length} purchased item{purchasedGroceryItems.length === 1 ? "" : "s"} ready for PDF/Excel</em>
        </div>
      </section>

      <section className="grocery-record-layout">
        <article className="panel grocery-current-spend-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Current month</span>
              <h3>Category Grocery Spend</h3>
            </div>
          </header>
          {categoryRows.length ? (
            <div className="grocery-category-records">
              <div className="grocery-category-overview">
                <div className="grocery-donut-card">
                  <DonutChart slices={categoryRows.map((row) => ({ label: row.category.name, amount: row.purchasedAmount, color: row.category.color }))} />
                  <span>
                    <b>{formatCurrency(currentRecord.purchasedAmount, true)}</b>
                    <small>actual purchased spend</small>
                  </span>
                </div>
                <div className="grocery-category-rank-list">
                  {categoryRows.map((row) => (
                    <article key={row.category.id} style={{ "--record-color": row.category.color, "--record-percent": row.percent } as CSSProperties}>
                      <GroceryIconBadge name={row.category.icon || "ShoppingBasket"} color={premiumCategoryColor(row.category)} size="xs" />
                      <span>
                        <b>{row.category.name}</b>
                        <small>{row.percent}% of actual spend</small>
                      </span>
                      <strong>{formatCurrency(row.purchasedAmount, true)}</strong>
                      <i />
                    </article>
                  ))}
                </div>
              </div>
              <div className="grocery-category-card-grid">
                {categoryRows.map((row) => (
                  <article key={row.category.id} className="grocery-category-record-card" style={{ "--record-color": row.category.color } as CSSProperties}>
                    <GroceryIconBadge name={row.category.icon || "ShoppingBasket"} color={premiumCategoryColor(row.category)} size="sm" />
                    <span>
                      <b>{row.category.name}</b>
                      <small>{row.purchasedItems}/{row.totalItems} purchased | {row.percent}% share</small>
                    </span>
                    <strong>{formatCurrency(row.purchasedAmount, true)}</strong>
                    <small>Estimate {formatCurrency(row.estimatedTotal, true)} | Pending {formatCurrency(row.pendingAmount, true)}</small>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon="ShoppingBasket" title="No grocery purchases" message="Mark grocery items as purchased to see category-wise monthly expense stats." actionLabel="Open Grocery" onAction={onOpenGrocery} />
          )}
        </article>

        <article className="panel grocery-record-history-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Records</span>
              <h3>Monthwise Grocery Expense</h3>
            </div>
          </header>
          {monthlyRecords.length ? (
            <div className="grocery-record-timeline">
              {monthlyRecords.map((record) => {
                const recordTopCategory = groceryCategoryRecords(data, record.monthKey)[0];
                const completion = Math.round(safePercent(record.purchasedItems, record.totalItems));
                return (
                  <button
                    type="button"
                    key={record.monthKey}
                    className={`grocery-timeline-card ${record.monthKey === monthKey ? "is-active" : ""}`}
                    onClick={() => onMonthChange(record.monthKey)}
                    style={{ "--record-color": recordTopCategory?.category.color ?? "#EC6530", "--record-percent": completion } as CSSProperties}
                  >
                    <span className="grocery-timeline-marker">
                      <AppIcon name={record.monthKey === monthKey ? "CircleCheckBig" : "CalendarDays"} size={16} />
                    </span>
                    <span className="grocery-timeline-body">
                      <span className="grocery-timeline-head">
                        <span>
                          <b>{monthLabel(record.monthKey)}</b>
                          <small>{record.lists} list{record.lists === 1 ? "" : "s"} | actual purchased total</small>
                        </span>
                        <strong>{formatCurrency(record.purchasedAmount, true)}</strong>
                      </span>
                      <span className="grocery-timeline-stats">
                        <em>{record.purchasedItems}/{record.totalItems} purchased</em>
                        <em>{record.pendingItems} pending</em>
                        <em>{completion}% complete</em>
                      </span>
                      <span className="grocery-timeline-progress"><i /></span>
                      <span className="grocery-timeline-foot">
                        <span>{recordTopCategory ? `Top: ${recordTopCategory.category.name}` : "No category spend"}</span>
                        <span>Estimate {formatCurrency(record.estimatedTotal, true)}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="CalendarDays" title="No month records" message="Create a grocery list and mark items purchased to build monthly history." actionLabel="Open Grocery" onAction={onOpenGrocery} />
          )}
        </article>

        <article className="panel monthly-grocery-planner-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Planner</span>
              <h3>Monthly Grocery Planner</h3>
            </div>
            <span className="tiny-chip">{plannerCompletion}% done</span>
          </header>
          <div className="monthly-planner-compact">
            <div className="planner-mini-grid">
              <SummaryPill label="Plan" value={formatCurrency(currentRecord.estimatedTotal, true)} />
              <SummaryPill label="Actual" value={formatCurrency(currentRecord.purchasedAmount, true)} />
              <SummaryPill label="Pending" value={formatCurrency(currentRecord.pendingAmount, true)} />
            </div>
            <div className="planner-progress" style={{ "--planner-percent": plannerCompletion } as CSSProperties}>
              <span>
                <b>{currentRecord.purchasedItems}/{currentRecord.totalItems}</b>
                <small>purchased</small>
              </span>
              <i />
            </div>
            <div className="planner-note-grid">
              <span>
                <AppIcon name="ShoppingBasket" size={16} />
                <b>{currentRecord.lists}</b>
                <small>monthly lists</small>
              </span>
              <span>
                <AppIcon name="PackageOpen" size={16} />
                <b>{topPendingCategory?.category.name ?? "No pending"}</b>
                <small>top pending category</small>
              </span>
            </div>
            <button type="button" className="secondary-button" onClick={onOpenGrocery}>
              <AppIcon name="ListPlus" size={17} />
              Manage Grocery List
            </button>
          </div>
        </article>

        <article className="panel grocery-list-record-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Purchased Ledger</span>
              <h3>{monthLabel(monthKey)} Purchased Items</h3>
            </div>
            <span className="tiny-chip">{purchasedGroceryItems.length} item{purchasedGroceryItems.length === 1 ? "" : "s"}</span>
          </header>
          {purchasedGroceryItems.length ? (
            <div className="data-table grocery-record-table purchased-grocery-record-table">
              <div className="table-head">
                <span>Item</span>
                <span>Category</span>
                <span>Qty</span>
                <span>Unit</span>
                <span>Actual Price</span>
                <span>Actual Total</span>
                <span>Notes</span>
              </div>
              {purchasedGroceryItems.map((item) => {
                const category = categoryById(data.categories, item.categoryId);
                return (
                  <div className="table-row" key={item.id}>
                  <span className="expense-title-cell" style={{ "--expense-color": premiumCategoryColor(category) } as CSSProperties}>
                    <i />
                    <span className="expense-title-icon">
                      <GroceryIconBadge name={item.icon || category?.icon || "ShoppingBasket"} color={premiumCategoryColor(category)} size="xs" />
                    </span>
                    <span>
                      <b>{item.name}</b>
                      <small>{item.priority} priority</small>
                    </span>
                  </span>
                  <span>{category?.name ?? "Other"}</span>
                  <span>{item.quantity}</span>
                  <span>{item.unit}</span>
                  <span>{formatCurrency(item.actualPricePerUnit, true)}</span>
                  <span>{formatCurrency(itemActualTotal(item), true)}</span>
                  <span>{item.notes || "-"}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="ShoppingBasket" title="No purchased items this month" message="Mark grocery items as purchased to build this month's purchased ledger." actionLabel="Open Grocery" onAction={onOpenGrocery} />
          )}
        </article>
      </section>
    </div>
  );
}

function SettingsScreen({
  data,
  syncStatus,
  cloudReady,
  onProfile,
  onSettings,
  onManualSync,
  onSignOut,
  onBackup,
  onImport,
  onReset,
  onRestoreDefaults,
  onLogin,
}: {
  data: AppData;
  syncStatus: SyncStatus;
  cloudReady: boolean;
  onProfile: (patch: Partial<AppData["profile"]>) => void;
  onSettings: (patch: Partial<AppData["settings"]>) => void;
  onManualSync: () => void;
  onSignOut: () => void;
  onBackup: () => void;
  onImport: (file: File | null) => void;
  onReset: () => void;
  onRestoreDefaults: () => void;
  onLogin: () => void;
}) {
  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onProfile({ name: valueOf(form, "name"), email: valueOf(form, "email") || undefined });
  }

  const settings = settingsWithDefaults(data.settings);
  const groceryCategoryCount = data.categories.filter((category) => category.type === "grocery" && !category.archived).length;
  const activeMasterCount = data.masterGroceryItems.filter((item) => item.active).length;
  const defaultListPreview = defaultGroceryListTitle(settings.defaultListNameFormat, getMonthKey());
  const stylePresetOptions = [
    { accent: "forest", backgroundStyle: "ivoryGlow", label: "Rasoi Classic", detail: "Warm ivory, forest, gold, and terracotta.", colors: ["#F7F2E8", "#FFFDFA", "#0F3D2E", "#B8872F", "#B86145"] },
    { accent: "mint", backgroundStyle: "mintAurora", label: "Fresh Sabzi", detail: "Soft green freshness with calm gold accents.", colors: ["#F6FBF2", "#FFFEFA", "#155A45", "#DCEFD9", "#C19A46"] },
    { accent: "teal", backgroundStyle: "cleanWhite", label: "Clean Ledger", detail: "White khata surface with muted teal support.", colors: ["#FFFFFF", "#FAF8F1", "#12382A", "#D8D0BF", "#8BBDB3"] },
  ] as const;
  const currentStylePreset = stylePresetOptions.find((option) => option.accent === settings.accent && option.backgroundStyle === settings.backgroundStyle) ?? stylePresetOptions[0];

  function setSoundVolume(soundVolume: AppData["settings"]["soundVolume"]) {
    onSettings({ soundVolume, soundEffects: soundVolume !== "Off" });
  }

  return (
    <div className="screen">
      <section className="section-head">
        <div>
          <span className="eyebrow">Control Room</span>
          <h2>Settings</h2>
        </div>
        <div className="head-actions">
          <button type="button" className="secondary-button" onClick={onBackup}>
            <Download size={18} />
            Backup
          </button>
          <label className="secondary-button file-action">
            <Upload size={18} />
            Import
            <input type="file" accept="application/json" onChange={(event) => onImport(event.target.files?.[0] ?? null)} />
          </label>
        </div>
      </section>

      <section className="settings-overview-strip" aria-label="Settings overview">
        <article className="settings-status-card">
          <MotionLogo icon={data.profile.accessMode === "cloud" ? "Cloud" : "ShieldCheck"} tone={data.profile.accessMode === "cloud" ? "sage" : "forest"} />
          <span>
            <small>Access</small>
            <b>{data.profile.accessMode === "cloud" ? "Cloud Sync" : "Local Guest"}</b>
            <em>{syncStatus}</em>
          </span>
        </article>
        <article className="settings-status-card">
          <MotionLogo icon="Sparkles" tone="gold" />
          <span>
            <small>Style</small>
            <b>{currentStylePreset.label}</b>
            <em>{titleCase(settings.motion)} motion</em>
          </span>
        </article>
        <article className="settings-status-card">
          <MotionLogo icon="ShoppingBasket" tone="forest" />
          <span>
            <small>Grocery Workflow</small>
            <b>{activeMasterCount} master items</b>
            <em>{settings.autoUpdateMasterFromPurchased ? "Auto master update on" : "Manual master update"}</em>
          </span>
        </article>
        <article className="settings-status-card">
          <MotionLogo icon="FileText" tone="coral" />
          <span>
            <small>Export</small>
            <b>{settings.pdfExportStyle} PDF</b>
            <em>{settings.exportIncludeNotes ? "Notes included" : "Notes hidden"}</em>
          </span>
        </article>
      </section>

      <section className="settings-grid">
        <article className="panel settings-panel--profile">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Profile</span>
              <h3>Household</h3>
            </div>
            <span className={`sync-chip sync-chip--${syncStatus}`}>
              <Cloud size={16} />
              {syncStatus}
            </span>
          </header>
          <form className="settings-form" onSubmit={submitProfile}>
            <label>
              <span>Name</span>
              <input name="name" defaultValue={data.profile.name} required />
            </label>
            <label>
              <span>Email</span>
              <input name="email" type="email" defaultValue={data.profile.email ?? ""} />
            </label>
            <button type="submit" className="primary-button">
              <Check size={16} />
              Save Profile
            </button>
          </form>
          <div className="button-row">
            {data.profile.accessMode === "guest" ? (
              <button type="button" className="secondary-button" onClick={onLogin}>
                <Cloud size={18} />
                Login for Sync
              </button>
            ) : (
              <button type="button" className="secondary-button" onClick={onSignOut}>
                <LogOut size={18} />
                Logout
              </button>
            )}
            <button type="button" className="secondary-button" onClick={onManualSync}>
              <Cloud size={18} />
              Manual Sync
            </button>
          </div>
          <div className={`status-pill ${cloudReady ? "status-pill--good" : "status-pill--warning"}`}>
            <ShieldCheck size={16} />
            {cloudReady ? "Firebase web config detected" : "Firebase env values are empty"}
          </div>
        </article>

        <article className="panel settings-panel--appearance">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Appearance</span>
              <h3>Theme and Motion</h3>
            </div>
          </header>
          <div className="settings-appearance-stack">
            <div className="settings-control-row">
              <span className="settings-subtitle">Mode</span>
              <div className="segmented-grid segmented-grid--tight">
                {(["light", "dark", "system"] as const).map((theme) => (
                  <button key={theme} type="button" className={settings.theme === theme ? "is-active" : ""} onClick={() => onSettings({ theme })}>
                    {titleCase(theme)}
                  </button>
                ))}
              </div>
            </div>
            <div className="theme-preview settings-theme-preview">
              <span>Current</span>
              <b>{titleCase(resolveTheme(settings))}</b>
              <span className="settings-preview-swatches" aria-hidden="true">
                {currentStylePreset.colors.map((color) => <i key={color} style={{ background: color }} />)}
              </span>
            </div>
            <div className="settings-control-row settings-control-row--stack">
              <span className="settings-subtitle">Style preset</span>
              <div className="settings-style-presets">
                {stylePresetOptions.map((option) => {
                  const isActive = settings.accent === option.accent && settings.backgroundStyle === option.backgroundStyle;
                  return (
                  <button
                    key={`${option.accent}-${option.backgroundStyle}`}
                    type="button"
                    className={isActive ? "is-active" : ""}
                    onClick={() => onSettings({ accent: option.accent, backgroundStyle: option.backgroundStyle })}
                  >
                    <span className="settings-palette-swatches" aria-hidden="true">
                      {option.colors.map((color) => <i key={color} style={{ background: color }} />)}
                    </span>
                    <span>
                      <b>{option.label}</b>
                      <small>{option.detail}</small>
                    </span>
                  </button>
                  );
                })}
              </div>
            </div>
            <div className="settings-control-row">
              <span className="settings-subtitle">Motion</span>
              <div className="segmented-grid segmented-grid--tight">
                {(["full", "balanced", "reduced", "off"] as const).map((motion) => (
                  <button key={motion} type="button" className={settings.motion === motion ? "is-active" : ""} onClick={() => onSettings({ motion })}>
                    {titleCase(motion)}
                  </button>
                ))}
              </div>
            </div>
            <div className="settings-control-row">
              <span className="settings-subtitle">Density</span>
              <div className="segmented-grid segmented-grid--tight">
                {(["Comfortable", "Compact"] as const).map((layoutDensity) => (
                  <button
                    key={layoutDensity}
                    type="button"
                    className={settings.layoutDensity === layoutDensity ? "is-active" : ""}
                    onClick={() => onSettings({ layoutDensity })}
                  >
                    {layoutDensity}
                  </button>
                ))}
                {(["Airy", "Dense"] as const).map((cardDensity) => (
                  <button
                    key={cardDensity}
                    type="button"
                    className={settings.cardDensity === cardDensity ? "is-active" : ""}
                    onClick={() => onSettings({ cardDensity })}
                  >
                    {cardDensity}
                  </button>
                ))}
              </div>
            </div>
            <div className="settings-control-row">
              <span className="settings-subtitle">Sound</span>
              <div className="segmented-grid segmented-grid--tight">
                {(["Off", "Low", "Medium"] as const).map((soundVolume) => (
                  <button key={soundVolume} type="button" className={settings.soundVolume === soundVolume ? "is-active" : ""} onClick={() => setSoundVolume(soundVolume)}>
                    {soundVolume}
                  </button>
                ))}
              </div>
            </div>
            <details className="settings-advanced-panel">
              <summary>
                <span>
                  <b>Advanced live effects</b>
                  <small>Fine tune visual motion without changing the core theme.</small>
                </span>
                <ChevronRight size={16} />
              </summary>
              <div className="toggle-list settings-toggle-grid">
                <Toggle label="Chart animation" checked={settings.chartAnimation} onChange={(value) => onSettings({ chartAnimation: value })} />
                <Toggle label="Cursor effects" checked={settings.cursorEffects} onChange={(value) => onSettings({ cursorEffects: value })} />
                <Toggle label="Parallax" checked={settings.parallax} onChange={(value) => onSettings({ parallax: value })} />
                <Toggle label="Floating background" checked={settings.floatingBackground} onChange={(value) => onSettings({ floatingBackground: value })} />
              </div>
            </details>
          </div>
        </article>

        <article className="panel settings-panel--grocery">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Grocery Defaults</span>
              <h3>Monthly Workflow</h3>
            </div>
            <span className="tiny-chip">{activeMasterCount} master items</span>
          </header>
          <div className="settings-form">
            <label>
              <span>Default list name</span>
              <select value={settings.defaultListNameFormat} onChange={(event) => onSettings({ defaultListNameFormat: event.target.value as AppData["settings"]["defaultListNameFormat"] })}>
                <option value="Month Grocery">June 2026 Grocery</option>
                <option value="Rasoi Month">Rasoi June 2026</option>
                <option value="Grocery Month Year">Grocery June 2026</option>
              </select>
            </label>
            <label>
              <span>Monthly reminder day</span>
              <input type="number" min="1" max="31" value={settings.monthlyReminderDay} onChange={(event) => onSettings({ monthlyReminderDay: clamp(Number(event.target.value) || 1, 1, 31) })} />
            </label>
          </div>
          <div className="settings-preview-card">
            <AppIcon name="ListPlus" size={18} />
            <span>
              <b>{defaultListPreview}</b>
              <small>Preview for next quick grocery list</small>
            </span>
          </div>
          <div className="toggle-list">
            <Toggle label="Auto carry forward previous month list" checked={settings.autoCarryForwardPreviousMonth} onChange={(value) => onSettings({ autoCarryForwardPreviousMonth: value })} />
            <Toggle label="Update master item after purchase" checked={settings.autoUpdateMasterFromPurchased} onChange={(value) => onSettings({ autoUpdateMasterFromPurchased: value })} />
            <Toggle label="Pending grocery reminder" checked={settings.pendingGroceryReminder} onChange={(value) => onSettings({ pendingGroceryReminder: value })} />
          </div>
        </article>

        <article className="panel settings-panel--export">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Export & PDF</span>
              <h3>Download Defaults</h3>
            </div>
          </header>
          <div className="settings-subgroup">
            <span className="settings-subtitle">PDF style</span>
            <div className="segmented-grid">
              {(["Compact", "Detailed"] as const).map((pdfExportStyle) => (
                <button key={pdfExportStyle} type="button" className={settings.pdfExportStyle === pdfExportStyle ? "is-active" : ""} onClick={() => onSettings({ pdfExportStyle })}>
                  {pdfExportStyle}
                </button>
              ))}
            </div>
          </div>
          <div className="toggle-list">
            <Toggle label="Include notes by default" checked={settings.exportIncludeNotes} onChange={(value) => onSettings({ exportIncludeNotes: value })} />
            <Toggle label="Include category totals" checked={settings.exportIncludeCategory} onChange={(value) => onSettings({ exportIncludeCategory: value })} />
            <Toggle label="Include actual total columns" checked={settings.exportIncludeActualTotal} onChange={(value) => onSettings({ exportIncludeActualTotal: value })} />
          </div>
          <div className="settings-preview-card">
            <FileText size={18} />
            <span>
              <b>{settings.pdfExportStyle} PDF</b>
              <small>{settings.exportIncludeNotes ? "Notes on" : "Notes off"} | {settings.exportIncludeCategory ? "Category totals on" : "Category totals off"}</small>
            </span>
          </div>
        </article>

        <article className="panel settings-panel--regional">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Regional</span>
              <h3>Preferences</h3>
            </div>
          </header>
          <div className="settings-form">
            <label>
              <span>Currency</span>
              <select value={settings.currency} onChange={() => onSettings({ currency: "INR" })}>
                <option>INR</option>
              </select>
            </label>
            <label>
              <span>Date format</span>
              <select value={settings.dateFormat} onChange={(event) => onSettings({ dateFormat: event.target.value as AppData["settings"]["dateFormat"] })}>
                <option>dd MMM yyyy</option>
                <option>yyyy-MM-dd</option>
              </select>
            </label>
            <label>
              <span>First day of week</span>
              <select value={settings.firstDayOfWeek} onChange={(event) => onSettings({ firstDayOfWeek: event.target.value as AppData["settings"]["firstDayOfWeek"] })}>
                <option>Monday</option>
                <option>Sunday</option>
              </select>
            </label>
            <label>
              <span>Monthly cycle start</span>
              <input type="number" min="1" max="31" value={settings.monthCycleStart} onChange={(event) => onSettings({ monthCycleStart: clamp(Number(event.target.value) || 1, 1, 31) })} />
            </label>
          </div>
        </article>

        <article className="panel danger-panel settings-panel--data">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Data</span>
              <h3>Management</h3>
            </div>
            <span className="tiny-chip">{groceryCategoryCount} grocery categories</span>
          </header>
          <div className="settings-preview-card">
            <ShieldCheck size={18} />
            <span>
              <b>Grocery data controls</b>
              <small>Category editing is available in Grocery &gt; Category Builder.</small>
            </span>
          </div>
          <div className="button-row">
            <button type="button" className="secondary-button" onClick={onBackup}>
              <Download size={18} />
              Export Backup
            </button>
            <button type="button" className="secondary-button" onClick={onRestoreDefaults}>
              <Check size={18} />
              Restore Defaults
            </button>
            <button type="button" className="danger-button" onClick={onReset}>
              Reset Local Data
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(event) => {
          event.stopPropagation();
          onChange(event.currentTarget.checked);
        }}
      />
    </label>
  );
}

function NotificationsScreen({
  notifications,
  onMark,
  onClearRead,
}: {
  notifications: AppNotification[];
  onMark: (id: string, read: boolean) => void;
  onClearRead: () => void;
}) {
  return (
    <div className="screen">
      <section className="section-head">
        <div>
          <span className="eyebrow">Alerts</span>
          <h2>Notifications Center</h2>
        </div>
        <button type="button" className="secondary-button" onClick={onClearRead}>
          Clear Read
        </button>
      </section>
      <section className="panel">
        {notifications.length ? (
          <div className="notification-list">
            {notifications.map((notification) => (
              <article key={notification.id} className={notification.read ? "is-read" : ""}>
                <AppIcon name={notification.type === "bill" ? "Bell" : notification.type === "budget" ? "Gauge" : notification.type === "export" ? "Download" : "Sparkles"} />
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <small>{formatDate(notification.createdAt)}</small>
                </div>
                <button type="button" className="small-button" onClick={() => onMark(notification.id, !notification.read)}>
                  {notification.read ? "Unread" : "Read"}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon="BellOff" title="No notifications" message="Budget, sync, export, and bill alerts will appear here." />
        )}
      </section>
    </div>
  );
}

function QuickAddModal({
  mode,
  data,
  monthKey,
  onClose,
  onMode,
  onCreateList,
  onAddItem,
  onAddExpense,
  onUpsertBudget,
  onAddBill,
  onReceipt,
}: {
  mode: QuickMode | null;
  data: AppData;
  monthKey: string;
  onClose: () => void;
  onMode: (mode: QuickMode | null) => void;
  onCreateList: (title: string, listType: GroceryListType) => void;
  onAddItem: (input: AddGroceryItemInput, force?: boolean) => void;
  onAddExpense: (input: Omit<Expense, "id" | "userId" | "createdAt" | "updatedAt">) => void;
  onUpsertBudget: (month: string, totalBudget: number, categoryBudgets: Record<string, number>) => void;
  onAddBill: (input: Omit<RecurringBill, "id" | "createdAt" | "updatedAt">) => void;
  onReceipt: (file: File | null, onReady: (receipt: { name: string; dataUrl: string }) => void) => void;
}) {
  const [receipt, setReceipt] = useState<{ name: string; dataUrl: string } | null>(null);
  const activeList = activeListForMonth(data.groceryLists, monthKey) ?? data.groceryLists[0];
  const groceryCategories = data.categories.filter((category) => category.type === "grocery" && !category.archived);
  const expenseCategories = data.categories.filter((category) => !category.archived);
  const quickListTitle = defaultGroceryListTitle(settingsWithDefaults(data.settings).defaultListNameFormat, monthKey);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode) return;
    const form = new FormData(event.currentTarget);
    if (mode === "list") {
      onCreateList(valueOf(form, "title"), valueOf(form, "listType") as GroceryListType);
    }
    if (mode === "grocery" && activeList) {
      const name = valueOf(form, "name");
      const categoryId = valueOf(form, "categoryId") || groceryCategories[0]?.id || "cat-grocery";
      const selectedIcon = valueOf(form, "icon");
      onAddItem({
        listId: valueOf(form, "listId") || activeList.id,
        name,
        categoryId,
        icon: normalizeGroceryIcon(name, categoryId, selectedIcon, data.categories),
        quantity: numberOf(form, "quantity", 1),
        unit: valueOf(form, "unit") as GroceryUnit,
        pricePerUnit: numberOf(form, "pricePerUnit", 0),
        actualPricePerUnit: numberOf(form, "actualPricePerUnit", numberOf(form, "pricePerUnit", 0)),
        priority: valueOf(form, "priority") as Priority,
        notes: valueOf(form, "notes"),
        favorite: Boolean(form.get("favorite")),
        saveToMaster: Boolean(form.get("saveToMaster")),
      });
    }
    if (mode === "expense") {
      onAddExpense({
        title: valueOf(form, "title"),
        amount: numberOf(form, "amount", 0),
        categoryId: valueOf(form, "categoryId") || expenseCategories[0]?.id || "cat-other",
        paymentMethodId: valueOf(form, "paymentMethodId") || data.paymentMethods[0]?.id || "pay-upi",
        date: valueOf(form, "date") || dateInputValue(),
        paid: Boolean(form.get("paid")),
        recurring: Boolean(form.get("recurring")),
        recurringRule: valueOf(form, "frequency") as ExpenseFrequency,
        receiptName: receipt?.name,
        receiptDataUrl: receipt?.dataUrl,
        notes: valueOf(form, "notes"),
        source: "Manual",
        plannedState: valueOf(form, "plannedState") as Expense["plannedState"],
      });
    }
    if (mode === "budget") {
      onUpsertBudget(monthKey, numberOf(form, "totalBudget", 0), {});
    }
    if (mode === "bill") {
      onAddBill({
        title: valueOf(form, "title"),
        amount: numberOf(form, "amount", 0),
        categoryId: valueOf(form, "categoryId") || "cat-subscription",
        frequency: valueOf(form, "frequency") as ExpenseFrequency,
        dueDay: numberOf(form, "dueDay", 1),
        reminder: Boolean(form.get("reminder")),
        paid: false,
        active: true,
      });
    }
    setReceipt(null);
    onClose();
  }

  return (
    <Modal title="Quick Add" eyebrow="Command" open={Boolean(mode)} onClose={onClose}>
      <div className="segmented-grid">
        {(["grocery", "expense", "list", "budget", "bill"] as QuickMode[]).map((entry) => (
          <button key={entry} type="button" className={mode === entry ? "is-active" : ""} onClick={() => onMode(entry)}>
            {entry}
          </button>
        ))}
      </div>
      <form className="modal-form" onSubmit={submit}>
        {mode === "grocery" ? (
          <>
            <select name="listId" defaultValue={activeList?.id}>
              {data.groceryLists.filter((list) => !list.archived).map((list) => <option key={list.id} value={list.id}>{list.title}</option>)}
            </select>
            <input name="name" placeholder="Item name" list="quick-master-grocery-options" required />
            <datalist id="quick-master-grocery-options">
              {data.masterGroceryItems.filter((item) => item.active).map((item) => <option key={item.id} value={item.name} />)}
            </datalist>
            <select name="categoryId" defaultValue={groceryCategories[0]?.id}>
              {groceryCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <select name="icon" defaultValue={groceryCategories[0]?.icon ?? "ShoppingBasket"}>
              {groceryIconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
            </select>
            <div className="form-pair">
              <input name="quantity" type="number" min="0.01" step="0.01" defaultValue="1" />
              <select name="unit" defaultValue="Packet">
                {groceryUnits.map((unit) => <option key={unit}>{unit}</option>)}
              </select>
            </div>
            <input name="pricePerUnit" type="number" min="0" step="0.01" placeholder="Estimate price" />
            <input name="actualPricePerUnit" type="number" min="0" step="0.01" placeholder="Actual price" />
            <select name="priority" defaultValue="Normal">
              <option>High</option>
              <option>Normal</option>
              <option>Low</option>
            </select>
            <input name="notes" placeholder="Notes" />
            <label className="check-field"><input type="checkbox" name="favorite" /> Favorite</label>
          </>
        ) : null}
        {mode === "expense" ? (
          <>
            <input name="title" placeholder="Expense title" required />
            <input name="amount" type="number" min="0" step="0.01" placeholder="Amount" required />
            <select name="categoryId" defaultValue="cat-grocery">
              {expenseCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <select name="paymentMethodId" defaultValue={data.paymentMethods.find((method) => method.default)?.id}>
              {data.paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
            </select>
            <input name="date" type="date" defaultValue={dateInputValue()} />
            <select name="plannedState" defaultValue="Planned">
              <option>Planned</option>
              <option>Unplanned</option>
            </select>
            <label className="check-field"><input type="checkbox" name="paid" defaultChecked /> Paid</label>
            <label className="check-field"><input type="checkbox" name="recurring" /> Recurring</label>
            <select name="frequency" defaultValue="Monthly">
              {expenseFrequencies.map((frequency) => <option key={frequency}>{frequency}</option>)}
            </select>
            <input name="notes" placeholder="Notes" />
            <label className="file-field">
              <Upload size={16} />
              {receipt?.name ?? "Receipt image"}
              <input type="file" accept="image/*" onChange={(event) => onReceipt(event.target.files?.[0] ?? null, setReceipt)} />
            </label>
          </>
        ) : null}
        {mode === "list" ? (
          <>
            <input name="title" placeholder="List title" defaultValue={quickListTitle} required />
            <select name="listType" defaultValue="Monthly">
              <option>Monthly</option>
              <option>Weekly</option>
              <option>Festival</option>
              <option>Custom</option>
            </select>
          </>
        ) : null}
        {mode === "budget" ? <input name="totalBudget" type="number" min="0" step="0.01" placeholder="Total monthly budget" required /> : null}
        {mode === "bill" ? (
          <>
            <input name="title" placeholder="Bill title" required />
            <input name="amount" type="number" min="0" step="0.01" placeholder="Amount" required />
            <select name="categoryId" defaultValue="cat-subscription">
              {expenseCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <select name="frequency" defaultValue="Monthly">
              {expenseFrequencies.map((frequency) => <option key={frequency}>{frequency}</option>)}
            </select>
            <input name="dueDay" type="number" min="1" max="31" defaultValue="1" />
            <label className="check-field"><input type="checkbox" name="reminder" defaultChecked /> Reminder</label>
          </>
        ) : null}
        <button type="submit" className="primary-button">
          <Check size={16} />
          Save
        </button>
      </form>
    </Modal>
  );
}

function SearchModal({ data, open, onClose, onNavigate }: { data: AppData; open: boolean; onClose: () => void; onNavigate: (view: ViewKey) => void }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const lower = query.toLowerCase();
    if (!lower) return [];
    return [
      ...data.groceryItems
        .filter((item) => item.name.toLowerCase().includes(lower))
        .map((item) => ({ id: item.id, title: item.name, detail: "Grocery item", view: "groceries" as ViewKey, icon: "ShoppingBasket" })),
      ...data.masterGroceryItems
        .filter((item) => item.active && item.name.toLowerCase().includes(lower))
        .map((item) => ({ id: item.id, title: item.name, detail: "Master grocery", view: "groceries" as ViewKey, icon: "ListPlus" })),
      ...data.expenses
        .filter((expense) => expense.title.toLowerCase().includes(lower))
        .map((expense) => ({ id: expense.id, title: expense.title, detail: formatCurrency(expense.amount), view: "expenses" as ViewKey, icon: "ReceiptIndianRupee" })),
      ...data.recurringBills
        .filter((bill) => bill.title.toLowerCase().includes(lower))
        .map((bill) => ({ id: bill.id, title: bill.title, detail: "Recurring bill", view: "expenses" as ViewKey, icon: "Repeat" })),
      ...data.notifications
        .filter((notification) => notification.title.toLowerCase().includes(lower) || notification.message.toLowerCase().includes(lower))
        .map((notification) => ({ id: notification.id, title: notification.title, detail: "Notification", view: "notifications" as ViewKey, icon: "Bell" })),
    ].slice(0, 12);
  }, [data, query]);
  return (
    <Modal title="Global Search" eyebrow="Find" open={open} onClose={onClose}>
      <label className="search-field">
        <Search size={18} />
        <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search groceries, master, expenses, bills, alerts" />
      </label>
      <div className="search-results">
        {results.map((result) => (
          <button key={`${result.view}-${result.id}`} type="button" onClick={() => { onNavigate(result.view); onClose(); }}>
            <AppIcon name={result.icon} />
            <span>
              <b>{result.title}</b>
              <small>{result.detail}</small>
            </span>
          </button>
        ))}
        {query && !results.length ? <EmptyState icon="SearchX" title="No matches" message="Try a different name, amount, bill, or alert." /> : null}
      </div>
    </Modal>
  );
}

function ExportModal({
  data,
  monthKey,
  open,
  busy,
  done,
  onClose,
  onExport,
}: {
  data: AppData;
  monthKey: string;
  open: boolean;
  busy: boolean;
  done: string;
  onClose: () => void;
  onExport: (options: ExportOptions) => void;
}) {
  const exportSettings = settingsWithDefaults(data.settings);
  const [type, setType] = useState<ExportOptions["reportType"]>("grocery");
  const [includePurchased, setIncludePurchased] = useState(true);
  const [includePending, setIncludePending] = useState(true);
  const [includePrices, setIncludePrices] = useState(exportSettings.exportIncludeActualTotal);
  const [includeNotes, setIncludeNotes] = useState(exportSettings.exportIncludeNotes);
  const [includeBranding, setIncludeBranding] = useState(true);
  const [includeCategoryTotals, setIncludeCategoryTotals] = useState(exportSettings.exportIncludeCategory);
  const activeList = activeListForMonth(data.groceryLists, monthKey) ?? data.groceryLists[0];

  useEffect(() => {
    if (!open) return;
    setIncludePrices(exportSettings.exportIncludeActualTotal);
    setIncludeNotes(exportSettings.pdfExportStyle === "Detailed" && exportSettings.exportIncludeNotes);
    setIncludeCategoryTotals(exportSettings.exportIncludeCategory);
  }, [open, exportSettings.exportIncludeActualTotal, exportSettings.exportIncludeCategory, exportSettings.exportIncludeNotes, exportSettings.pdfExportStyle]);

  return (
    <Modal title="Export Configuration" eyebrow="Export" open={open} onClose={onClose}>
      <div className="export-options">
        <div className="segmented-grid">
          <button type="button" className={type === "grocery" ? "is-active" : ""} onClick={() => setType("grocery")}>
            <FileText size={16} />
            Grocery PDF
          </button>
          <button type="button" className={type === "workbook" ? "is-active" : ""} onClick={() => setType("workbook")}>
            <FileSpreadsheet size={16} />
            Excel
          </button>
        </div>
        {type === "grocery" ? (
          <div className="toggle-list">
            <Toggle label="Purchased items" checked={includePurchased} onChange={setIncludePurchased} />
            <Toggle label="Pending items" checked={includePending} onChange={setIncludePending} />
            <Toggle label="Prices" checked={includePrices} onChange={setIncludePrices} />
            <Toggle label="Notes" checked={includeNotes} onChange={setIncludeNotes} />
            <Toggle label="Category totals" checked={includeCategoryTotals} onChange={setIncludeCategoryTotals} />
            <Toggle label="Branding" checked={includeBranding} onChange={setIncludeBranding} />
          </div>
        ) : (
          <div className="toggle-list">
            <Toggle label="Branding" checked={includeBranding} onChange={setIncludeBranding} />
          </div>
        )}
        <button
          type="button"
          className="primary-button export-button"
          disabled={busy}
          onClick={() =>
            onExport({
              reportType: type,
              monthKey,
              groceryListId: activeList?.id,
              includePurchased,
              includePending,
              includePrices,
              includeNotes,
              includeBranding,
              includeCategoryTotals,
            })
          }
        >
          <Download size={18} />
          {busy ? "Exporting..." : "Export"}
        </button>
        {busy ? (
          <div className="export-progress">
            <span />
            <p>Preparing summary, charts, grouped rows, totals, and download.</p>
          </div>
        ) : null}
        {done ? (
          <div className="success-view">
            <Check size={28} />
            <strong>{done}</strong>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

function AuthModal({
  mode,
  cloudReady,
  onClose,
  onMode,
  onSubmit,
  onGoogle,
}: {
  mode: AuthMode | null;
  cloudReady: boolean;
  onClose: () => void;
  onMode: (mode: AuthMode | null) => void;
  onSubmit: (mode: AuthMode, form: FormData) => void;
  onGoogle: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode) return;
    onSubmit(mode, new FormData(event.currentTarget));
  }
  return (
    <Modal title={mode === "signup" ? "Create Account" : mode === "forgot" ? "Forgot Password" : "Email Login"} eyebrow="Cloud Access" open={Boolean(mode)} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        {mode === "signup" ? <input name="name" placeholder="Name" required /> : null}
        <input name="email" type="email" placeholder="Email" required />
        {mode !== "forgot" ? <input name="password" type="password" placeholder="Password" required minLength={6} /> : null}
        {mode === "signup" ? <input name="confirmPassword" type="password" placeholder="Confirm password" required minLength={6} /> : null}
        {mode === "login" ? <label className="check-field"><input type="checkbox" name="remember" defaultChecked /> Remember session</label> : null}
        {mode === "signup" ? <label className="check-field"><input type="checkbox" name="terms" /> I acknowledge personal-use cloud sync</label> : null}
        <button type="submit" className="primary-button">
          <Cloud size={18} />
          {mode === "forgot" ? "Send Reset Email" : mode === "signup" ? "Create Account" : "Login"}
        </button>
      </form>
      <div className="button-row">
        <button type="button" className="secondary-button google-button" onClick={onGoogle} disabled={!cloudReady}>
          <span className="google-mark" aria-hidden="true">G</span>
          Continue with Google
        </button>
        <button type="button" className="ghost-button" onClick={() => onMode(mode === "signup" ? "login" : "signup")}>
          {mode === "signup" ? "Login" : "Create Account"}
        </button>
        {mode !== "forgot" ? <button type="button" className="ghost-button" onClick={() => onMode("forgot")}>Forgot Password</button> : null}
      </div>
      <div className={`status-pill ${cloudReady ? "status-pill--good" : "status-pill--warning"}`}>
        <ShieldCheck size={16} />
        {cloudReady ? "Firebase Authentication enabled by env" : "Add Firebase env values before cloud login"}
      </div>
    </Modal>
  );
}

function MergeChoiceModal({ pending, onChoose, onClose }: { pending: PendingCloud | null; onChoose: (choice: "merge" | "cloud" | "local") => void; onClose: () => void }) {
  return (
    <Modal title="Guest Data Merge" eyebrow="Cloud Sync" open={Boolean(pending)} onClose={onClose}>
      <div className="merge-options">
        <button type="button" className="primary-button" onClick={() => onChoose("merge")}>
          Merge Guest Data
        </button>
        <button type="button" className="secondary-button" onClick={() => onChoose("cloud")}>
          Use Cloud Data
        </button>
        <button type="button" className="ghost-button" onClick={() => onChoose("local")}>
          Keep Local Data for Now
        </button>
      </div>
    </Modal>
  );
}

function ReceiptModal({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  return (
    <Modal title={expense?.receiptName ?? "Receipt Preview"} eyebrow="Receipt" open={Boolean(expense)} onClose={onClose} wide>
      {expense?.receiptDataUrl ? (
        <figure className="receipt-preview">
          <img src={expense.receiptDataUrl} alt={expense.receiptName ?? "Receipt"} />
          <figcaption>{expense.title} | {formatCurrency(expense.amount)}</figcaption>
        </figure>
      ) : null}
    </Modal>
  );
}

function ConfirmationModal({ confirmation, onClose }: { confirmation: Confirmation | null; onClose: () => void }) {
  return (
    <Modal title={confirmation?.title ?? "Confirm"} eyebrow="Review" open={Boolean(confirmation)} onClose={onClose}>
      <p className="modal-copy">{confirmation?.message}</p>
      <div className="button-row">
        <button type="button" className="ghost-button" onClick={onClose}>Cancel</button>
        <button type="button" className={confirmation?.tone === "danger" ? "danger-button" : "primary-button"} onClick={confirmation?.onConfirm}>
          {confirmation?.confirmLabel ?? "Confirm"}
        </button>
      </div>
    </Modal>
  );
}

function ToastView({ toast }: { toast: Toast | null }) {
  if (!toast) return null;
  return <div className={`toast toast--${toast.tone}`}>{toast.message}</div>;
}

function InteractionSound({ enabled, volume }: { enabled: boolean; volume: AppData["settings"]["soundVolume"] }) {
  const audioRef = useRef<AudioContext | null>(null);
  const lastPlayedAt = useRef(0);
  const lastHoveredAt = useRef(0);
  const lastHoveredElement = useRef<Element | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const level = volume === "Medium" ? 1 : 0.58;

    type AudioContextWindow = Window &
      typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
      };
    const clickableSelector = [
      "button",
      "a[href]",
      "select",
      "summary",
      "[role='button']",
      "[role='tab']",
      "input[type='checkbox']",
      "input[type='radio']",
      "input[type='range']",
      "input[type='color']",
      "input[type='file']",
      "label.file-action",
      ".toggle-row",
    ].join(",");

    const getAudio = () => {
      if (audioRef.current?.state === "closed") audioRef.current = null;
      if (audioRef.current) return audioRef.current;
      const AudioContextConstructor = window.AudioContext || (window as AudioContextWindow).webkitAudioContext;
      if (!AudioContextConstructor) return null;
      audioRef.current = new AudioContextConstructor();
      return audioRef.current;
    };

    const isDisabled = (element: Element) => {
      if (
        (element instanceof HTMLButtonElement ||
          element instanceof HTMLInputElement ||
          element instanceof HTMLSelectElement ||
          element instanceof HTMLTextAreaElement) &&
        element.disabled
      ) {
        return true;
      }
      const nestedControl = element.querySelector("button,input,select,textarea");
      return (
        (nestedControl instanceof HTMLButtonElement ||
          nestedControl instanceof HTMLInputElement ||
          nestedControl instanceof HTMLSelectElement ||
          nestedControl instanceof HTMLTextAreaElement) &&
        nestedControl.disabled
      );
    };

    const playHoverCue = () => {
      const now = performance.now();
      if (now - lastHoveredAt.current < 90) return;
      lastHoveredAt.current = now;

      const audio = getAudio();
      if (!audio) return;
      if (audio.state === "suspended") void audio.resume();

      const start = audio.currentTime + 0.002;
      const end = start + 0.055;
      const master = audio.createGain();
      const tone = audio.createOscillator();

      master.gain.setValueAtTime(0.0001, start);
      master.gain.exponentialRampToValueAtTime(0.014 * level, start + 0.006);
      master.gain.exponentialRampToValueAtTime(0.0001, end);

      tone.type = "sine";
      tone.frequency.setValueAtTime(1040, start);
      tone.frequency.exponentialRampToValueAtTime(1240, end);

      tone.connect(master);
      master.connect(audio.destination);
      tone.start(start);
      tone.stop(end);
      tone.onended = () => {
        tone.disconnect();
        master.disconnect();
      };
    };

    const playKeyboardClick = () => {
      const now = performance.now();
      if (now - lastPlayedAt.current < 38) return;
      lastPlayedAt.current = now;

      const audio = getAudio();
      if (!audio) return;
      if (audio.state === "suspended") void audio.resume();

      const start = audio.currentTime + 0.002;
      const end = start + 0.052;
      const master = audio.createGain();
      const filter = audio.createBiquadFilter();
      const tickTone = audio.createOscillator();
      const tickGain = audio.createGain();
      const bodyTone = audio.createOscillator();
      const bodyGain = audio.createGain();

      master.gain.setValueAtTime(0.9, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(4200, start);

      tickTone.type = "square";
      tickTone.frequency.setValueAtTime(1800, start);
      tickTone.frequency.exponentialRampToValueAtTime(880, end);
      tickGain.gain.setValueAtTime(0.0001, start);
      tickGain.gain.exponentialRampToValueAtTime(0.07 * level, start + 0.004);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, end);

      bodyTone.type = "triangle";
      bodyTone.frequency.setValueAtTime(260, start);
      bodyGain.gain.setValueAtTime(0.0001, start);
      bodyGain.gain.exponentialRampToValueAtTime(0.02 * level, start + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.042);

      tickTone.connect(tickGain);
      bodyTone.connect(bodyGain);
      tickGain.connect(filter);
      bodyGain.connect(filter);
      filter.connect(master);
      master.connect(audio.destination);

      tickTone.start(start);
      bodyTone.start(start);
      tickTone.stop(end);
      bodyTone.stop(start + 0.046);

      tickTone.onended = () => {
        tickTone.disconnect();
        tickGain.disconnect();
        bodyTone.disconnect();
        bodyGain.disconnect();
        filter.disconnect();
        master.disconnect();
      };
    };

    const getSoundControl = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null;
      const control = target.closest(clickableSelector);
      if (!control || control.closest("[data-sound-suppress='true']") || isDisabled(control)) return null;
      return control;
    };

    const handlePointer = (event: PointerEvent) => {
      if (event.button !== 0 || !getSoundControl(event.target)) return;
      playKeyboardClick();
    };

    const handleHover = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const control = getSoundControl(event.target);
      if (!control || lastHoveredElement.current === control) return;
      lastHoveredElement.current = control;
      playHoverCue();
    };

    const handleHoverOut = (event: PointerEvent) => {
      const control = getSoundControl(event.target);
      if (!control) return;
      if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return;
      if (lastHoveredElement.current === control) lastHoveredElement.current = null;
    };

    const handleKey = (event: KeyboardEvent) => {
      if (!["Enter", " "].includes(event.key) || !getSoundControl(event.target)) return;
      playKeyboardClick();
    };

    window.addEventListener("pointerover", handleHover, true);
    window.addEventListener("pointerout", handleHoverOut, true);
    window.addEventListener("pointerdown", handlePointer, true);
    window.addEventListener("keydown", handleKey, true);
    return () => {
      window.removeEventListener("pointerover", handleHover, true);
      window.removeEventListener("pointerout", handleHoverOut, true);
      window.removeEventListener("pointerdown", handlePointer, true);
      window.removeEventListener("keydown", handleKey, true);
    };
  }, [enabled, volume]);

  useEffect(() => {
    return () => {
      void audioRef.current?.close();
    };
  }, []);

  return null;
}

function LiveBackground({ enabled, motion }: { enabled: boolean; motion: AppData["settings"]["motion"] }) {
  if (!enabled) return null;
  return (
    <div className={`ambient-lights ambient-lights--${motion}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <i />
      <i />
      <i />
    </div>
  );
}

function ParallaxDriver({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let latestX = 0;
    let latestY = 0;
    const reset = () => {
      root.style.setProperty("--parallax-x", "0");
      root.style.setProperty("--parallax-y", "0");
      root.style.setProperty("--parallax-rx", "0");
      root.style.setProperty("--parallax-ry", "0");
    };
    if (!enabled) {
      reset();
      return undefined;
    }
    const move = (event: PointerEvent) => {
      latestX = event.clientX / window.innerWidth - 0.5;
      latestY = event.clientY / window.innerHeight - 0.5;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty("--parallax-x", `${Math.round(latestX * 16)}px`);
        root.style.setProperty("--parallax-y", `${Math.round(latestY * 10)}px`);
        root.style.setProperty("--parallax-rx", `${Math.round(latestX * -10)}px`);
        root.style.setProperty("--parallax-ry", `${Math.round(latestY * -8)}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      if (frame) window.cancelAnimationFrame(frame);
      reset();
    };
  }, [enabled]);
  return null;
}

function CursorGlow({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let frame = 0;
    let x = 0;
    let y = 0;
    const move = (event: MouseEvent) => {
      x = event.clientX - 160;
      y = event.clientY - 160;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (ref.current) ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled]);
  if (!enabled) return null;
  return <div ref={ref} className="cursor-glow" aria-hidden="true" />;
}

export default App;
