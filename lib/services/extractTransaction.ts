// Frontend-only build: the Gemini call is simulated. The scanner and voice
// screens work exactly as in the full app, but the "AI" returns realistic
// sample extractions instead of calling the API.
import type { ExtractedTransaction } from "@/types/transaction";
import { delay } from "@/lib/mock/storage";

export type { ExtractedTransaction } from "@/types/transaction";

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

const RECEIPTS: Omit<ExtractedTransaction, "date">[] = [
  { type: "EXPENSE", amount: 1248, category: "groceries", description: "DMart", transcript: null },
  { type: "EXPENSE", amount: 645, category: "food", description: "Domino's Pizza", transcript: null },
  { type: "EXPENSE", amount: 389, category: "health", description: "Apollo Pharmacy", transcript: null },
  { type: "EXPENSE", amount: 2199, category: "shopping", description: "Decathlon", transcript: null },
  { type: "EXPENSE", amount: 1500, category: "transport", description: "Indian Oil petrol pump", transcript: null },
];

const VOICE: (() => ExtractedTransaction)[] = [
  () => ({ type: "EXPENSE", amount: 450, category: "food", description: "Lunch at Cafe Coffee Day", date: today(), transcript: "I spent 450 on lunch at Cafe Coffee Day today" }),
  () => ({ type: "EXPENSE", amount: 200, category: "transport", description: "Auto to college", date: today(), transcript: "Paid 200 for auto to college" }),
  () => ({ type: "INCOME", amount: 5000, category: "freelance", description: "Freelance payment", date: today(), transcript: "Got 5000 rupees freelance payment today" }),
  () => ({ type: "EXPENSE", amount: 400, category: "groceries", description: "Groceries", date: yesterday(), transcript: "I spent 400 on groceries yesterday" }),
];

let receiptIdx = 0;
let voiceIdx = 0;

export async function extractTransactionFromReceipt(
  _base64Image: string,
  _mimeType: string
): Promise<ExtractedTransaction> {
  await delay(1800);
  const r = RECEIPTS[receiptIdx++ % RECEIPTS.length];
  return { ...r, date: today() };
}

export async function extractTransactionFromVoice(
  _base64Audio: string,
  _mimeType: string
): Promise<ExtractedTransaction> {
  await delay(1800);
  return VOICE[voiceIdx++ % VOICE.length]();
}
