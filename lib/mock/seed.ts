// Sample data for the demo account, so every screen has something to show.
import { uid } from "./storage";

export const DEMO_USER_ID = "user_demo_finpilot";
export const DEMO_EMAIL = "demo@finpilot.app";
export const DEMO_PASSWORD = "demo1234";

type Row = Record<string, any>;

function daysAgo(n: number, hour = 12) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, (n * 17) % 60, 0, 0);
  return d.toISOString();
}

export function buildSeed(): Record<string, Row[]> {
  const created = daysAgo(60);
  const cash = { id: uid(), user_id: DEMO_USER_ID, name: "Cash", type: "CASH", balance: 0, is_default: true, created_at: created };
  const bank = { id: uid(), user_id: DEMO_USER_ID, name: "HDFC Savings", type: "BANK", balance: 0, is_default: false, created_at: daysAgo(59) };
  const card = { id: uid(), user_id: DEMO_USER_ID, name: "ICICI Credit Card", type: "CREDIT_CARD", balance: 0, is_default: false, created_at: daysAgo(58) };

  // [daysAgo, account, type, amount, category, description, input_method, transcript]
  const raw: [number, Row, "INCOME" | "EXPENSE", number, string, string, string, string | null][] = [
    [55, bank, "INCOME", 45000, "salary", "Monthly salary", "MANUAL", null],
    [54, cash, "INCOME", 5000, "other_income", "Starting balance", "MANUAL", null],
    [50, bank, "EXPENSE", 12000, "rent", "Room rent", "MANUAL", null],
    [47, card, "EXPENSE", 2350, "groceries", "DMart", "RECEIPT_SCAN", null],
    [44, cash, "EXPENSE", 180, "transport", "Auto to college", "VOICE", "Paid 180 for auto to college"],
    [41, card, "EXPENSE", 649, "subscriptions", "Netflix", "MANUAL", null],
    [38, cash, "EXPENSE", 420, "food", "Lunch with friends", "VOICE", "Spent 420 on lunch with friends"],
    [35, bank, "INCOME", 8000, "freelance", "Website project", "MANUAL", null],
    [33, card, "EXPENSE", 1899, "shopping", "Myntra order", "MANUAL", null],
    [31, bank, "EXPENSE", 1450, "utilities", "Electricity bill", "RECEIPT_SCAN", null],
    [26, bank, "INCOME", 45000, "salary", "Monthly salary", "MANUAL", null],
    [24, bank, "EXPENSE", 12000, "rent", "Room rent", "MANUAL", null],
    [22, card, "EXPENSE", 2780, "groceries", "Reliance Fresh", "RECEIPT_SCAN", null],
    [20, cash, "EXPENSE", 250, "transport", "Metro card recharge", "VOICE", "Recharged metro card for 250"],
    [18, card, "EXPENSE", 560, "entertainment", "PVR movie tickets", "MANUAL", null],
    [16, cash, "EXPENSE", 340, "food", "Swiggy dinner", "VOICE", "Ordered dinner on Swiggy for 340"],
    [14, bank, "EXPENSE", 3200, "education", "Udemy courses", "MANUAL", null],
    [12, card, "EXPENSE", 799, "health", "Apollo Pharmacy", "RECEIPT_SCAN", null],
    [10, cash, "EXPENSE", 150, "personal_care", "Haircut", "MANUAL", null],
    [9, card, "EXPENSE", 1249, "groceries", "DMart weekly shopping", "RECEIPT_SCAN", null],
    [8, bank, "EXPENSE", 599, "utilities", "Jio Fiber broadband", "MANUAL", null],
    [7, cash, "EXPENSE", 220, "food", "Cafe Coffee Day", "VOICE", "Spent 220 at Cafe Coffee Day"],
    [6, bank, "INCOME", 6500, "freelance", "Logo design client", "MANUAL", null],
    [5, card, "EXPENSE", 2499, "shopping", "Amazon headphones", "MANUAL", null],
    [4, cash, "EXPENSE", 120, "transport", "Rapido bike ride", "VOICE", "Paid 120 for a Rapido ride"],
    [3, card, "EXPENSE", 860, "food", "Domino's pizza", "RECEIPT_SCAN", null],
    [2, bank, "EXPENSE", 199, "subscriptions", "Spotify Premium", "MANUAL", null],
    [1, cash, "EXPENSE", 90, "food", "Tea and snacks", "VOICE", "Spent 90 on tea and snacks"],
    [0, card, "EXPENSE", 1520, "groceries", "BigBasket order", "RECEIPT_SCAN", null],
  ];

  const transactions = raw.map(([d, acc, type, amount, category, description, input_method, transcript], i) => {
    acc.balance += type === "INCOME" ? amount : -amount;
    const date = daysAgo(d, 9 + (i % 10));
    return {
      id: uid(), user_id: DEMO_USER_ID, account_id: acc.id, type, amount, category, description, date,
      status: "COMPLETED", input_method, voice_transcript: transcript, is_flagged: false, flag_reason: null,
      created_at: date, updated_at: date,
    };
  });

  return {
    users: [{ clerk_id: DEMO_USER_ID, email: DEMO_EMAIL, name: "Ajinkya Nirwal", image_url: null, currency: "INR", created_at: created }],
    accounts: [cash, bank, card],
    transactions,
    budgets: [{ id: uid(), user_id: DEMO_USER_ID, amount: 30000, last_alert_sent: null, created_at: created, updated_at: created }],
  };
}
