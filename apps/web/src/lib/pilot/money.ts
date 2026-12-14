const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND"]);
const THREE_DECIMAL = new Set(["BHD", "KWD", "OMR", "TND"]);

export function currencyExponent(currency: string): number {
  const code = currency.toUpperCase();
  if (ZERO_DECIMAL.has(code)) return 0;
  if (THREE_DECIMAL.has(code)) return 3;
  return 2;
}

export function isIsoCurrency(value: string): boolean {
  return /^[A-Z]{3}$/.test(value);
}

/** Parse a major-unit amount into integer minor units. Rejects negatives and extra precision. */
export function parseMinorUnits(raw: string, currency: string): number | null {
  const code = currency.trim().toUpperCase();
  if (!isIsoCurrency(code)) return null;
  const cleaned = raw.trim().replace(/,/g, "").replace(/\s/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const exponent = currencyExponent(code);
  const [whole, fraction = ""] = cleaned.split(".");
  if (fraction.length > exponent) return null;
  const padded = fraction.padEnd(exponent, "0");
  const minor = Number(whole) * 10 ** exponent + (padded ? Number(padded) : 0);
  if (!Number.isSafeInteger(minor)) return null;
  return minor;
}

export function formatMinorUnits(minor: number, currency: string): string {
  const code = currency.toUpperCase();
  const exponent = currencyExponent(code);
  const negative = minor < 0;
  const abs = Math.abs(minor);
  const scale = 10 ** exponent;
  const major = exponent === 0 ? String(abs) : `${Math.trunc(abs / scale)}.${String(abs % scale).padStart(exponent, "0")}`;
  try {
    const formatted = new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: code,
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    }).format(negative ? -Number(major) : Number(major));
    return formatted;
  } catch {
    return `${negative ? "-" : ""}${major} ${code}`;
  }
}
