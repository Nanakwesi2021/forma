/** Currencies the platform knows about. Only enabled ones are offered; amounts are stored in GHS pesewas. */
export interface Currency { code: string; symbol: string; digits: number; rate: number; enabled: boolean }
export const CURRENCIES: Record<string, Currency> = {
  GHS: { code: "GHS", symbol: "GH₵", digits: 2, rate: 1, enabled: true },
  // rate stays 0 until a live exchange-rate source is connected
  USD: { code: "USD", symbol: "$", digits: 2, rate: 0, enabled: false },
  EUR: { code: "EUR", symbol: "€", digits: 2, rate: 0, enabled: false },
  GBP: { code: "GBP", symbol: "£", digits: 2, rate: 0, enabled: false },
};
export const DEFAULT_CURRENCY = "GHS";

export function money(minor: number, code = DEFAULT_CURRENCY) {
  const c = CURRENCIES[code]?.enabled ? CURRENCIES[code] : CURRENCIES[DEFAULT_CURRENCY];
  const value = (minor * c.rate) / 100;
  const digits = Number.isInteger(value) ? 0 : c.digits;
  return c.symbol + value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
