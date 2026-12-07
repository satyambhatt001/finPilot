import { getCategoryConfig } from "@/constants/categories";
import type { Budget } from "@/lib/services/budgets";
import type { Transaction } from "@/lib/services/transactions";
import { formatPrice } from "@/lib/utils";
import { format, isSameMonth, subDays } from "date-fns";

function buildContext(
  transactions: Transaction[],
  budget: Budget | null,
  currency: string
) {
  const now = new Date();
  const cutoff = subDays(now, 30);
  const recent = transactions.filter((tx) => new Date(tx.date) >= cutoff);
  const thisMonthExpense = transactions
    .filter((tx) => tx.type === "EXPENSE" && isSameMonth(new Date(tx.date), now))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const spentByCategory: Record<string, number> = {};
  let income = 0;
  let expense = 0;

  recent.forEach((tx) => {
    if (tx.type === "EXPENSE") {
      expense += tx.amount;
      spentByCategory[tx.category] = (spentByCategory[tx.category] ?? 0) + tx.amount;
    } else {
      income += tx.amount;
    }
  });

  const categoryLines = Object.entries(spentByCategory)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([category, amount]) =>
        `- ${getCategoryConfig(category as any).label}: ${formatPrice(amount, currency)}`
    )
    .join("\n");

  const budgetLine = budget
    ? `${formatPrice(thisMonthExpense, currency)} spent of ${formatPrice(
        budget.amount,
        currency
      )} monthly budget`
    : "No monthly budget set.";

  const txLines = recent
    .slice(0, 40)
    .map(
      (tx) =>
        `- ${format(new Date(tx.date), "d MMM yyyy")} | ${tx.type} | ${
          getCategoryConfig(tx.category).label
        } | ${formatPrice(tx.amount, currency)}${
          tx.description ? ` | ${tx.description}` : ""
        }`
    )
    .join("\n");

  return `Last 30 days summary:
Total income: ${formatPrice(income, currency)}
Total expense: ${formatPrice(expense, currency)}

Spending by category:
${categoryLines || "No expenses recorded."}

Monthly budget:
${budgetLine}

Recent transactions:
${txLines || "No transactions recorded."}`;
}

// Frontend-only build: answers are worked out on the device from the user's
// own transactions instead of calling Gemini, so the assistant still gives
// real, data-based replies in the demo.
export async function askAssistant(
  question: string,
  transactions: Transaction[],
  budget: Budget | null,
  currency: string
) {
  await new Promise((r) => setTimeout(r, 900));
  const q = question.toLowerCase();
  const now = new Date();
  const cutoff = subDays(now, 30);
  const recent = transactions.filter((tx) => new Date(tx.date) >= cutoff);
  const monthExpense = transactions
    .filter((tx) => tx.type === "EXPENSE" && isSameMonth(new Date(tx.date), now))
    .reduce((s, tx) => s + tx.amount, 0);
  const income = recent.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
  const expense = recent.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
  const byCat: Record<string, number> = {};
  recent.filter((t) => t.type === "EXPENSE").forEach((t) => (byCat[t.category] = (byCat[t.category] ?? 0) + t.amount));
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const fp = (n: number) => formatPrice(n, currency);
  const label = (k: string) => getCategoryConfig(k as any).label;

  if (!transactions.length) return "You haven't recorded any transactions yet. Add a few and I can analyse your spending.";

  const matchedCat = cats.find(([k]) => q.includes(k.replace("_", " ")) || q.includes(label(k).toLowerCase().split(" ")[0]));
  if (matchedCat)
    return `In the last 30 days you spent ${fp(matchedCat[1])} on ${label(matchedCat[0])}, which is ${Math.round((matchedCat[1] / (expense || 1)) * 100)}% of your total spending.`;

  if (q.includes("budget") || q.includes("left") || q.includes("remaining")) {
    if (!budget) return `You haven't set a monthly budget yet. So far this month you've spent ${fp(monthExpense)}.`;
    const left = budget.amount - monthExpense;
    const day = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const projected = (monthExpense / day) * daysInMonth;
    return `You've spent ${fp(monthExpense)} of your ${fp(budget.amount)} budget this month, so ${left >= 0 ? `${fp(left)} is left` : `you're over by ${fp(-left)}`}. At your current pace you'll spend about ${fp(projected)} by month end${projected > budget.amount ? ", which is above your budget — try cutting back on " + (cats[0] ? label(cats[0][0]) : "non-essentials") + "." : ", which is within budget."}`;
  }

  if (q.includes("most") || q.includes("top") || q.includes("biggest") || q.includes("where")) {
    const top = cats.slice(0, 3).map(([k, v]) => `${label(k)} (${fp(v)})`).join(", ");
    return `Your top spending categories in the last 30 days are ${top}.`;
  }

  if (q.includes("save") || q.includes("tip") || q.includes("reduce") || q.includes("cut")) {
    const top = cats[0];
    return `You saved ${fp(income - expense)} in the last 30 days (income ${fp(income)}, spending ${fp(expense)}).${top ? ` Your biggest category is ${label(top[0])} at ${fp(top[1])}; trimming it by 10% would save about ${fp(top[1] * 0.1)} a month.` : ""}`;
  }

  if (q.includes("income") || q.includes("earn")) return `You received ${fp(income)} in income over the last 30 days.`;

  return `In the last 30 days you earned ${fp(income)} and spent ${fp(expense)} across ${recent.filter((t) => t.type === "EXPENSE").length} expenses. ${cats[0] ? `Your biggest category was ${label(cats[0][0])} (${fp(cats[0][1])}).` : ""} This month you've spent ${fp(monthExpense)}${budget ? ` of your ${fp(budget.amount)} budget` : ""}.`;
}

// Kept so the prompt context builder from the full version stays available.
export const _buildContext = buildContext;
