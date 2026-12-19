const TSETMC_API = "https://cdn.tsetmc.com/api";

type SearchItem = { insCode?: string; lVal18AFC?: string; lVal30?: string };
type QuotePayload = {
  closingPriceInfo?: {
    pDrCotVal?: number | string; pClosing?: number | string; priceChange?: number | string;
    priceYesterday?: number | string; priceChangePercent?: number | string;
    zTotTran?: number | string; qTotTran5J?: number | string; qTotCap?: number | string;
    instrumentState?: { cEtavalTitle?: string };
  };
};

function normalizeSymbol(value: string) {
  return value.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\s+/g, "").trim();
}

async function tsetmcJson<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${TSETMC_API}/${path}`, {
      method: "GET",
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent": "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
        Referer: "https://www.tsetmc.com/",
      },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`TSETMC HTTP ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

/** Called inside Android: uses the phone's active network and public IP, not Render. */
export async function getPhoneQuote(symbol: string, fallback: any = {}) {
  const search = await tsetmcJson<{ instrumentSearch?: SearchItem[] }>(
    `Instrument/GetInstrumentSearch/${encodeURIComponent(symbol)}`,
  );
  const candidates = Array.isArray(search.instrumentSearch) ? search.instrumentSearch : [];
  const exact = candidates.find(
    (item) => normalizeSymbol(item.lVal18AFC ?? "") === normalizeSymbol(symbol),
  );
  if (!exact?.insCode) throw new Error(`نماد ${symbol} در جست‌وجوی TSETMC پیدا نشد.`);

  const payload = await tsetmcJson<QuotePayload>(
    `ClosingPrice/GetClosingPriceInfo/${encodeURIComponent(exact.insCode)}`,
  );
  const quote = payload.closingPriceInfo;
  if (!quote) throw new Error("پاسخ قیمت TSETMC ساختار معتبر ندارد.");

  const price = Number(quote.pDrCotVal ?? quote.pClosing);
  const previous = Number(quote.priceYesterday);
  if (!Number.isFinite(price) || price <= 0) throw new Error("قیمت معتبر از TSETMC دریافت نشد.");

  const changePct = Number.isFinite(Number(quote.priceChangePercent))
    ? Number(quote.priceChangePercent)
    : Number.isFinite(previous) && previous > 0 ? ((price - previous) / previous) * 100 : 0;

  return {
    symbol, name: exact.lVal30 || fallback.name || symbol, type: fallback.type || "stock",
    price, change_pct: changePct, data_mode: "phone_live_quote", source: "TSETMC",
    received_at: new Date().toISOString(), market_state: quote.instrumentState?.cEtavalTitle || "نامشخص",
    volume: Number(quote.qTotTran5J ?? 0), trade_count: Number(quote.zTotTran ?? 0),
    traded_value: Number(quote.qTotCap ?? 0), day_change: Number(quote.priceChange ?? 0),
  };
}

/** Two symbols at a time to keep requests gentle on the exchange. */
export async function enrichWithPhoneQuotes(rows: any[]) {
  const output: any[] = [];
  for (let index = 0; index < rows.length; index += 2) {
    const batch = rows.slice(index, index + 2);
    const results = await Promise.all(batch.map(async (row) => {
      try { return { ...row, ...(await getPhoneQuote(row.symbol, row)) }; }
      catch (error) {
        return { ...row, data_mode: "sample",
          phone_source_error: error instanceof Error ? error.message : "اتصال مستقیم ناموفق بود." };
      }
    }));
    output.push(...results);
  }
  return output;
}
