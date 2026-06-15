import type {
  AppData,
  Category,
  Expense,
  GroceryItem,
  GroceryList,
  GroceryListSummary,
  MonthlyBudget,
  MonthlySummary,
} from "../types";
import { getMonthKey } from "./format";

export function itemTotal(item: GroceryItem) {
  return Math.max(0, item.quantity) * Math.max(0, item.pricePerUnit);
}

export function itemActualTotal(item: GroceryItem) {
  return Math.max(0, item.quantity) * Math.max(0, item.actualPricePerUnit ?? item.pricePerUnit);
}

export function listItems(data: AppData, listId: string) {
  return data.groceryItems.filter((item) => item.listId === listId);
}

export function groceryListSummary(items: GroceryItem[]): GroceryListSummary {
  return items.reduce<GroceryListSummary>(
    (summary, item) => {
      const total = itemTotal(item);
      const actualTotal = itemActualTotal(item);
      summary.totalItems += 1;
      summary.estimatedTotal += total;
      summary.actualTotal += actualTotal;
      if (item.purchased) {
        summary.purchasedItems += 1;
        summary.purchasedAmount += total;
        summary.actualPurchasedAmount += actualTotal;
      } else {
        summary.pendingItems += 1;
        summary.pendingAmount += total;
      }
      return summary;
    },
    {
      totalItems: 0,
      purchasedItems: 0,
      pendingItems: 0,
      estimatedTotal: 0,
      actualTotal: 0,
      purchasedAmount: 0,
      actualPurchasedAmount: 0,
      pendingAmount: 0,
    },
  );
}

export function expensesForMonth(expenses: Expense[], monthKey: string) {
  return expenses.filter((expense) => getMonthKey(new Date(expense.date)) === monthKey);
}

export function budgetForMonth(budgets: MonthlyBudget[], monthKey: string) {
  return budgets.find((budget) => budget.monthKey === monthKey);
}

export function activeListForMonth(lists: GroceryList[], monthKey: string) {
  return lists.find((list) => !list.archived && list.monthKey === monthKey) ?? lists.find((list) => !list.archived);
}

export function categoryById(categories: Category[], id: string) {
  return categories.find((category) => category.id === id);
}

export function categoryTotals(expenses: Expense[], categories: Category[]) {
  return categories
    .map((category) => ({
      category,
      amount: expenses
        .filter((expense) => expense.categoryId === category.id)
        .reduce((total, expense) => total + Math.max(0, expense.amount), 0),
    }))
    .filter((entry) => entry.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

export function paymentTotals(data: AppData, expenses: Expense[]) {
  return data.paymentMethods
    .map((method) => ({
      method,
      amount: expenses
        .filter((expense) => expense.paymentMethodId === method.id)
        .reduce((total, expense) => total + Math.max(0, expense.amount), 0),
    }))
    .filter((entry) => entry.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

export function monthlySummary(data: AppData, monthKey: string): MonthlySummary {
  const monthExpenses = expensesForMonth(data.expenses, monthKey);
  const budget = budgetForMonth(data.budgets, monthKey)?.totalBudget ?? 0;
  const spent = monthExpenses.reduce((total, expense) => total + Math.max(0, expense.amount), 0);
  const grocerySpent = monthExpenses
    .filter((expense) => {
      const category = categoryById(data.categories, expense.categoryId);
      return category?.type === "grocery" || category?.id === "cat-grocery";
    })
    .reduce((total, expense) => total + Math.max(0, expense.amount), 0);
  const activeList = activeListForMonth(data.groceryLists, monthKey);
  const pendingGroceryItems = activeList ? listItems(data, activeList.id).filter((item) => !item.purchased).length : 0;
  const unpaidBills = data.recurringBills.filter((bill) => bill.active && !bill.paid).length;
  const remaining = budget - spent;
  const savingsPercent = budget > 0 ? Math.max(0, Math.round((remaining / budget) * 100)) : 0;
  return { monthKey, budget, spent, grocerySpent, remaining, savingsPercent, unpaidBills, pendingGroceryItems };
}

export function budgetRows(data: AppData, monthKey: string) {
  const budget = budgetForMonth(data.budgets, monthKey);
  const monthExpenses = expensesForMonth(data.expenses, monthKey);
  return data.categories
    .filter((category) => !category.archived)
    .map((category) => {
      const actual = monthExpenses
        .filter((expense) => expense.categoryId === category.id)
        .reduce((total, expense) => total + Math.max(0, expense.amount), 0);
      const planned = budget?.categoryBudgets[category.id] ?? 0;
      return {
        category,
        planned,
        actual,
        remaining: planned - actual,
        percent: planned > 0 ? Math.round((actual / planned) * 100) : actual > 0 ? 100 : 0,
      };
    })
    .filter((row) => row.planned > 0 || row.actual > 0)
    .sort((a, b) => b.actual - a.actual);
}

export function mergeAppData(local: AppData, cloud: AppData | null) {
  if (!cloud) return local;
  const mergeById = <T extends { id: string; updatedAt?: string }>(a: T[], b: T[]) => {
    const map = new Map<string, T>();
    [...a, ...b].forEach((item) => {
      const existing = map.get(item.id);
      if (!existing || new Date(item.updatedAt ?? 0).getTime() >= new Date(existing.updatedAt ?? 0).getTime()) {
        map.set(item.id, item);
      }
    });
    return Array.from(map.values());
  };

  return {
    ...local,
    profile: {
      ...cloud.profile,
      name: cloud.profile.name || local.profile.name,
      accessMode: "cloud" as const,
      updatedAt: new Date().toISOString(),
    },
    settings: { ...local.settings, ...cloud.settings },
    categories: mergeById(local.categories, cloud.categories),
    paymentMethods: mergeById(local.paymentMethods, cloud.paymentMethods),
    groceryLists: mergeById(local.groceryLists, cloud.groceryLists),
    groceryItems: mergeById(local.groceryItems, cloud.groceryItems),
    masterGroceryItems: mergeById(local.masterGroceryItems ?? [], cloud.masterGroceryItems ?? []),
    masterGroceryLists: mergeById(local.masterGroceryLists ?? [], cloud.masterGroceryLists ?? []),
    expenses: mergeById(local.expenses, cloud.expenses),
    budgets: mergeById(local.budgets, cloud.budgets),
    recurringBills: mergeById(local.recurringBills, cloud.recurringBills),
    notifications: mergeById(local.notifications, cloud.notifications),
    syncQueue: [],
  };
}
