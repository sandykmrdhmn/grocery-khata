import type { AppData, GroceryItem, GroceryList, MasterGroceryItem, MasterGroceryList, MonthlyBudget, RecurringBill, Expense } from "../types";
import { defaultCategories, defaultMasterGroceryItems, defaultMasterGroceryLists, defaultPaymentMethods, defaultSettings } from "./defaults";
import { createId, nowIso } from "../utils/ids";
import { getMonthKey } from "../utils/format";

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function createStarterData(): AppData {
  const timestamp = nowIso();
  const monthKey = getMonthKey();
  const userId = createId("guest");
  const listId = createId("list");

  const groceryList: GroceryList = {
    id: listId,
    userId,
    title: "Monthly Essentials",
    listType: "Monthly",
    monthKey,
    archived: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const groceryItems: GroceryItem[] = [
    ["Basmati rice", "cat-grains", 5, "Kilogram", 105, true, "High", "Keep airtight", true],
    ["Toor dal", "cat-grains", 2, "Kilogram", 155, false, "High", "", true],
    ["Milk", "cat-dairy", 12, "Packet", 34, true, "Normal", "", false],
    ["Curd", "cat-dairy", 4, "Packet", 45, false, "Normal", "", false],
    ["Spinach", "cat-produce", 2, "Packet", 35, false, "Normal", "Buy fresh", true],
    ["Dishwash liquid", "cat-cleaning", 1, "Bottle", 185, true, "Normal", "", false],
    ["Shampoo", "cat-personal", 1, "Bottle", 310, false, "Low", "", false],
  ].map(([name, categoryId, quantity, unit, pricePerUnit, purchased, priority, notes, favorite]) => ({
    id: createId("item"),
    listId,
    name: String(name),
    categoryId: String(categoryId),
    icon: defaultCategories.find((category) => category.id === String(categoryId))?.icon ?? "ShoppingBasket",
    quantity: Number(quantity),
    unit: unit as GroceryItem["unit"],
    pricePerUnit: Number(pricePerUnit),
    actualPricePerUnit: Number(pricePerUnit),
    purchased: Boolean(purchased),
    priority: priority as GroceryItem["priority"],
    notes: String(notes),
    favorite: Boolean(favorite),
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  const masterGroceryItems: MasterGroceryItem[] = defaultMasterGroceryItems.map((item) => ({
    ...item,
    icon: item.icon ?? defaultCategories.find((category) => category.id === item.categoryId)?.icon ?? "ShoppingBasket",
    defaultActualPricePerUnit: item.defaultActualPricePerUnit ?? item.defaultPricePerUnit,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  const masterGroceryLists: MasterGroceryList[] = defaultMasterGroceryLists.map((list) => ({
    ...list,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  const expenses: Expense[] = [
    ["Monthly rent", 18000, "cat-rent", "pay-bank", true, "Planned", "Manual"],
    ["Electricity bill", 2450, "cat-electricity", "pay-upi", true, "Planned", "Manual"],
    ["Internet", 899, "cat-internet", "pay-upi", true, "Planned", "Manual"],
    ["Vegetables and fruits", 1480, "cat-grocery", "pay-upi", true, "Planned", "Manual"],
    ["Fuel top-up", 2200, "cat-fuel", "pay-credit", true, "Unplanned", "Manual"],
    ["Medical store", 740, "cat-medical", "pay-upi", true, "Unplanned", "Manual"],
    ["Streaming plan", 649, "cat-subscription", "pay-credit", false, "Planned", "Recurring bill"],
  ].map(([title, amount, categoryId, paymentMethodId, paid, plannedState, source], index) => ({
    id: createId("expense"),
    userId,
    title: String(title),
    amount: Number(amount),
    categoryId: String(categoryId),
    paymentMethodId: String(paymentMethodId),
    date: daysFromNow(index - 5),
    paid: Boolean(paid),
    recurring: source === "Recurring bill",
    recurringRule: source === "Recurring bill" ? "Monthly" : undefined,
    notes: "",
    source: source as Expense["source"],
    plannedState: plannedState as Expense["plannedState"],
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  const budget: MonthlyBudget = {
    id: createId("budget"),
    monthKey,
    totalBudget: 52000,
    categoryBudgets: {
      "cat-grocery": 9000,
      "cat-rent": 18000,
      "cat-electricity": 2600,
      "cat-internet": 1000,
      "cat-fuel": 4000,
      "cat-medical": 2500,
      "cat-shopping": 5000,
      "cat-subscription": 1500,
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const recurringBills: RecurringBill[] = [
    {
      id: createId("bill"),
      title: "Rent transfer",
      amount: 18000,
      categoryId: "cat-rent",
      frequency: "Monthly",
      dueDay: 5,
      reminder: true,
      paid: true,
      active: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: createId("bill"),
      title: "Internet renewal",
      amount: 899,
      categoryId: "cat-internet",
      frequency: "Monthly",
      dueDay: 12,
      reminder: true,
      paid: true,
      active: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: createId("bill"),
      title: "Streaming plan",
      amount: 649,
      categoryId: "cat-subscription",
      frequency: "Monthly",
      dueDay: 22,
      reminder: true,
      paid: false,
      active: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];

  return {
    schemaVersion: 1,
    profile: {
      id: userId,
      name: "Guest Household",
      accessMode: "guest",
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    settings: defaultSettings,
    categories: defaultCategories,
    paymentMethods: defaultPaymentMethods,
    groceryLists: [groceryList],
    groceryItems,
    masterGroceryItems,
    masterGroceryLists,
    expenses,
    budgets: [budget],
    recurringBills,
    notifications: [
      {
        id: createId("notification"),
        type: "bill",
        title: "Recurring bill pending",
        message: "Streaming plan remains unpaid this month.",
        read: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: createId("notification"),
        type: "backup",
        title: "Local backup available",
        message: "Export a backup after major monthly edits.",
        read: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],
    syncQueue: [],
  };
}
