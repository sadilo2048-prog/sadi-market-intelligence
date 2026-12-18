// Persian formatting: digits, Toman/Rial, Solar Hijri (Jalali) dates.
// @ts-ignore - jalaali-js ships no types
import { toJalaali } from "jalaali-js";

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const faDigits = (s: string | number) => String(s).replace(/\d/g, (d) => FA[+d]).replace(/\./g, "٫");

export const fmt = (n: number | null | undefined, digits = 0) => {
  if (n === null || n === undefined || isNaN(n)) return "—";
  const fixed = Math.abs(n).toFixed(digits);
  const [i, f] = fixed.split(".");
  const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (n < 0 ? "−" : "") + faDigits(grouped).replace(/,/g, "٬") + (f ? "٫" + faDigits(f) : "");
};

export const toman = (rial: number) => rial / 10;

/** Compact big numbers, e.g. 98,500 میلیارد */
export const compact = (rial: number, unit: "toman" | "rial" = "toman") => {
  const v = unit === "toman" ? rial / 10 : rial;
  const a = Math.abs(v);
  if (a >= 1e12) return `${fmt(v / 1e12, 1)} همت`;
  if (a >= 1e9) return `${fmt(v / 1e9, 1)} میلیارد`;
  if (a >= 1e6) return `${fmt(v / 1e6, 1)} میلیون`;
  return fmt(v);
};

export const pct = (n: number) => `${n > 0 ? "+" : ""}${fmt(n, 2)}٪`;

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

export const jalali = (iso: string | Date, withTime = false) => {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const base = `${faDigits(j.jd)} ${MONTHS[j.jm - 1]} ${faDigits(j.jy)}`;
  if (!withTime) return base;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${base} - ${faDigits(hh)}:${faDigits(mm)}`;
};

export const jalaliShort = (iso: string) => {
  const d = new Date(iso);
  const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return faDigits(`${j.jm}/${j.jd}`);
};

export const TYPE_LABEL: Record<string, string> = { stock: "سهام", fund: "صندوق", bond: "اوراق", option: "اختیار" };
export const SIGNAL_LABEL: Record<string, string> = { buy_watch: "فرصت خرید", neutral: "خنثی", avoid: "پرهیز" };
