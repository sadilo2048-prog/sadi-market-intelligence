const TSETMC_API = "https://cdn.tsetmc.com/api";

type SearchItem = { insCode?: string; lVal18AFC?: string; lVal30?: string };
type QuotePayload = { closingPriceInfo?: Record<string, any> };
type DailyPrice = {
  dEven?: number | string; hEven?: number | string;
  pClosing?: number | string; pDrCotVal?: number | string;
  priceChange?: number | string; priceMin?: number | string;
  priceMax?: number | string; priceFirst?: number | string;
  priceYesterday?: number | string; zTotTran?: number | string;
  qTotTran5J?: number | string; qTotCap?: number | string;
};

const quoteCache = new Map<string, { savedAt: number; value: any }>();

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

async function resolveInstrument(symbol: string): Promise<SearchItem> {
  const search = await tsetmcJson<{ instrumentSearch?: SearchItem[] }>(
    `Instrument/GetInstrumentSearch/${encodeURIComponent(symbol)}`,
  );
  const candidates = Array.isArray(search.instrumentSearch) ? search.instrumentSearch : [];
  const exact = candidates.find(
    (item) => normalizeSymbol(item.lVal18AFC ?? "") === normalizeSymbol(symbol),
  );
  if (!exact?.insCode) throw new Error(`نماد ${symbol} در جست‌وجوی TSETMC پیدا نشد.`);
  return exact;
}

function dateFromTsetmc(value: unknown): string | null {
  const raw = String(value ?? "");
  if (!/^\d{8}$/.test(raw)) return null;
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}T00:00:00.000Z`;
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function emaSeries(values: number[], period: number): number[] {
  if (!values.length) return [];
  const multiplier = 2 / (period + 1);
  const output = [values[0]];
  for (let i = 1; i < values.length; i++) {
    output.push(values[i] * multiplier + output[i - 1] * (1 - multiplier));
  }
  return output;
}

function calculateTechnical(history: any[]) {
  const closes = history.map((item) => item.close);
  const sma20 = closes.length >= 20 ? average(closes.slice(-20)) : null;
  const sma50 = closes.length >= 50 ? average(closes.slice(-50)) : null;
  let rsi14: number | null = null;
  if (closes.length >= 15) {
    const changes = closes.slice(-15).slice(1).map((value, index) => value - closes.slice(-15)[index]);
    const gains = average(changes.map((value) => Math.max(value, 0))) ?? 0;
    const losses = average(changes.map((value) => Math.max(-value, 0))) ?? 0;
    rsi14 = losses === 0 ? 100 : 100 - 100 / (1 + gains / losses);
  }
  let macd: number | null = null;
  if (closes.length >= 26) {
    const fast = emaSeries(closes, 12);
    const slow = emaSeries(closes, 26);
    macd = fast[fast.length - 1] - slow[slow.length - 1];
  }
  const last20 = history.slice(-20);
  const lows = last20.map((item) => item.low).filter((value: number) => value > 0);
  const highs = last20.map((item) => item.high).filter((value: number) => value > 0);
  const ranges = history.slice(-15).map((item, index, list) => {
    const previousClose = index > 0 ? list[index - 1].close : item.close;
    return Math.max(item.high - item.low, Math.abs(item.high - previousClose), Math.abs(item.low - previousClose));
  }).filter((value: number) => Number.isFinite(value) && value >= 0);
  const atr14 = ranges.length >= 14 ? average(ranges.slice(-14)) : null;
  const volumes = history.map((item) => item.volume).filter((value: number) => value > 0);
  const volumeAverage20 = volumes.length >= 20 ? average(volumes.slice(-20)) : null;
  const latestVolume = volumes.length ? volumes[volumes.length - 1] : null;
  return {
    trend: sma20 == null || sma50 == null ? "تاریخچه ناکافی" : sma20 > sma50 ? "صعودی" : sma20 < sma50 ? "نزولی" : "خنثی",
    rsi14, macd, sma20, sma50, atr14,
    support: lows.length ? Math.min(...lows) : null,
    resistance: highs.length ? Math.max(...highs) : null,
    volume_ratio: latestVolume != null && volumeAverage20 ? latestVolume / volumeAverage20 : null,
    history_count: history.length,
  };
}

/** Called inside Android: uses the phone's active network and public IP, not Render. */
export async function getPhoneQuote(symbol: string, fallback: any = {}) {
  const cached = quoteCache.get(normalizeSymbol(symbol));
  if (cached && Date.now() - cached.savedAt < 25000) return { ...cached.value, type: fallback.type || cached.value.type };
  const exact = await resolveInstrument(symbol);
  const payload = await tsetmcJson<QuotePayload>(
    `ClosingPrice/GetClosingPriceInfo/${encodeURIComponent(exact.insCode!)}`,
  );
  const quote = payload.closingPriceInfo;
  if (!quote) throw new Error("پاسخ قیمت TSETMC ساختار معتبر ندارد.");

  const price = Number(quote.pDrCotVal ?? quote.pClosing);
  const previous = Number(quote.priceYesterday);
  if (!Number.isFinite(price) || price <= 0) throw new Error("قیمت معتبر از TSETMC دریافت نشد.");
  const changePct = quote.priceChangePercent != null && Number.isFinite(Number(quote.priceChangePercent))
    ? Number(quote.priceChangePercent)
    : Number.isFinite(previous) && previous > 0 ? ((price - previous) / previous) * 100 : null;

  const result = {
    symbol, name: exact.lVal30 || fallback.name || symbol, type: fallback.type || "stock",
    price, change_pct: changePct, data_mode: "phone_live_quote", source: "TSETMC",
    received_at: new Date().toISOString(), source_date: dateFromTsetmc(quote.dEven),
    market_state: quote.instrumentState?.cEtavalTitle || "نامشخص",
    volume: Number(quote.qTotTran5J ?? 0), trade_count: Number(quote.zTotTran ?? 0),
    traded_value: Number(quote.qTotCap ?? 0), day_change: Number(quote.priceChange ?? 0),
  };
  quoteCache.set(normalizeSymbol(symbol), { savedAt: Date.now(), value: result });
  return result;
}

async function getPhoneHistory(insCode: string) {
  try {
    const payload = await tsetmcJson<{ closingPriceDaily?: DailyPrice[] }>(
      `ClosingPrice/GetClosingPriceDailyList/${encodeURIComponent(insCode)}/120`,
    );
    const rows = Array.isArray(payload.closingPriceDaily) ? payload.closingPriceDaily : [];
    const history = rows.map((row) => ({
      date: dateFromTsetmc(row.dEven),
      close: Number(row.pClosing ?? row.pDrCotVal),
      last: Number(row.pDrCotVal ?? row.pClosing),
      open: Number(row.priceFirst ?? 0),
      high: Number(row.priceMax ?? 0),
      low: Number(row.priceMin ?? 0),
      volume: Number(row.qTotTran5J ?? 0),
      value: Number(row.qTotCap ?? 0),
      trades: Number(row.zTotTran ?? 0),
    })).filter((row) => row.date && Number.isFinite(row.close) && row.close > 0)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return history;
  } catch {
    return [];
  }
}

async function getPhoneCodal(insCode: string) {
  try {
    const payload = await tsetmcJson<{ preparedData?: any[] }>(
      `Codal/GetPreparedDataByInsCode/20/${encodeURIComponent(insCode)}`,
    );
    const rows = Array.isArray(payload.preparedData) ? payload.preparedData : [];
    return rows.map((row) => ({
      title: row.title ?? row.reportTitle ?? row.name ?? "اطلاعیه کدال",
      published_at: row.publishDateTime_Gregorian ?? row.publishDateTime ?? null,
      tracing_no: row.tracingNo ?? null,
      has_html: Boolean(row.hasHtmlReport),
      has_excel: Boolean(row.hasExcelReport),
      has_pdf: Boolean(row.hasPDFReport),
      source: "TSETMC/Codal",
    }));
  } catch {
    return [];
  }
}

async function getPhoneMessages(insCode: string) {
  try {
    const payload = await tsetmcJson<{ msg?: any[] }>(
      `Msg/GetMsgByInsCode/${encodeURIComponent(insCode)}`,
    );
    const rows = Array.isArray(payload.msg) ? payload.msg : [];
    return rows.slice(0, 20).map((row) => ({
      title: row.tseTitle ?? "پیام بازار",
      description: row.tseDesc ?? "",
      published_at: dateFromTsetmc(row.dEven),
      source: "TSETMC",
      reliability: "source_published",
    }));
  } catch {
    return [];
  }
}

/** Instrument detail: quote, daily history, exchange messages and Codal filing metadata from the phone. */
export async function getPhoneInstrumentData(symbol: string) {
  const exact = await resolveInstrument(symbol);
  const insCode = String(exact.insCode);
  const [quotePayload, history, codal, news] = await Promise.all([
    tsetmcJson<QuotePayload>(`ClosingPrice/GetClosingPriceInfo/${encodeURIComponent(insCode)}`),
    getPhoneHistory(insCode),
    getPhoneCodal(insCode),
    getPhoneMessages(insCode),
  ]);
  const rawQuote = quotePayload.closingPriceInfo;
  if (!rawQuote) throw new Error("پاسخ قیمت TSETMC ساختار معتبر ندارد.");
  const price = Number(rawQuote.pDrCotVal ?? rawQuote.pClosing);
  const previous = Number(rawQuote.priceYesterday);
  if (!Number.isFinite(price) || price <= 0) throw new Error("قیمت معتبر از TSETMC دریافت نشد.");
  const quote = {
    symbol, name: exact.lVal30 || symbol, type: inferInstrumentType(exact), price,
    change_pct: rawQuote.priceChangePercent != null && Number.isFinite(Number(rawQuote.priceChangePercent))
      ? Number(rawQuote.priceChangePercent)
      : previous > 0 ? ((price - previous) / previous) * 100 : null,
    data_mode: "phone_live_quote", source: "TSETMC",
    received_at: new Date().toISOString(), source_date: dateFromTsetmc(rawQuote.dEven),
    market_state: rawQuote.instrumentState?.cEtavalTitle || "نامشخص",
    volume: Number(rawQuote.qTotTran5J ?? 0), trade_count: Number(rawQuote.zTotTran ?? 0),
    traded_value: Number(rawQuote.qTotCap ?? 0), day_change: Number(rawQuote.priceChange ?? 0),
  };
  const technical = calculateTechnical(history);
  return {
    quote, history, technical, codal, news, live_only: true,
    data_check: {
      status: "partial",
      note: `قیمت جاری از TSETMC دریافت شده است. ${history.length} رکورد تاریخچه روزانه دریافت شد. ${codal.length} فراداده اطلاعیه کدال و ${news.length} پیام منبع بازار دریافت شد. این داده‌ها هنوز برای محاسبه بنیادی و صدور سیگنال کافی نیستند.`,
      sources: [
        { name: "TSETMC · قیمت زنده", received_at: quote.received_at, source_date: quote.source_date, price },
        { name: "TSETMC · تاریخچه روزانه", count: history.length, first_date: history[0]?.date ?? null, last_date: history[history.length - 1]?.date ?? null },
        { name: "Codal · فراداده اطلاعیه‌ها", count: codal.length },
      ],
    },
  };
}

/** Two symbols at a time to keep requests gentle on the exchange. */
export async function enrichWithPhoneQuotes(rows: any[]) {
  const output: any[] = [];
  for (let index = 0; index < rows.length; index += 2) {
    const batch = rows.slice(index, index + 2);
    const results = await Promise.all(batch.map(async (row) => {
      try { return { ...row, ...(await getPhoneQuote(row.symbol, row)) }; }
      catch { return null; }
    }));
    output.push(...results.filter(Boolean));
  }
  return output;
}

function inferInstrumentType(row: any) {
  const hint = normalizeSymbol([
    row.cgrValCotTitle, row.cgrValCot, row.instrumentType, row.type,
    row.lVal30, row.lVal18AFC,
  ].filter(Boolean).join(" "));
  if (/صندوق|ETF|fund/i.test(hint)) return "fund";
  if (/اوراق|اوراق|اخزا|تسه|bond/i.test(hint)) return "bond";
  if (/اختيار|اختیار|option|call|put/i.test(hint)) return "option";
  if (/سهام|stock|عادي|معمولی/i.test(hint)) return "stock";
  return "other";
}

async function getPhoneMarketMapRows() {
  const payload = await tsetmcJson<any>(
    "ClosingPrice/GetMarketMap?market=0&size=1920&sector=0&typeSelected=0&hEven=0",
  );
  const candidate = Array.isArray(payload)
    ? payload
    : payload.marketMap ?? payload.marketmap ?? payload.marketWatch ?? [];
  if (!Array.isArray(candidate)) throw new Error("ساختار نقشه بازار TSETMC معتبر نیست.");

  const rows = candidate.map((row: any) => ({
    symbol: row.lVal18AFC ?? row.symbol ?? "",
    name: row.lVal30 ?? row.name ?? "",
    type: inferInstrumentType(row),
    price: Number(row.pDrCotVal ?? row.pClosing ?? 0),
    change_pct: row.priceChangePercent != null && Number.isFinite(Number(row.priceChangePercent))
      ? Number(row.priceChangePercent)
      : Number(row.priceYesterday) > 0
        ? ((Number(row.pDrCotVal ?? row.pClosing) - Number(row.priceYesterday)) / Number(row.priceYesterday)) * 100
        : null,
    volume: Number(row.qTotTran5J ?? 0),
    trade_count: Number(row.zTotTran ?? 0),
    traded_value: Number(row.qTotCap ?? 0),
    source: "TSETMC",
    data_mode: "phone_live_quote",
    received_at: new Date().toISOString(),
  })).filter((row: any) =>
    row.symbol && Number.isFinite(row.price) && row.price > 0 && row.change_pct !== null && Number.isFinite(row.change_pct),
  );

  if (rows.length === 0) throw new Error("نقشه بازار TSETMC خالی است؛ داده زنده قابل تأیید نیست.");
  return rows;
}

/** Full market list from the phone's direct TSETMC connection; never substitutes fixtures. */
export async function getPhoneMarketInstruments() {
  return getPhoneMarketMapRows();
}

/** Market overview and movers are also fetched directly from the phone. */
export async function getPhoneMarketOverview() {
  const overviewPayload = await tsetmcJson<any>("MarketData/GetMarketOverview/0");
  const overview = overviewPayload.marketOverview ?? overviewPayload;
  if (!overview || typeof overview !== "object") throw new Error("پاسخ شاخص بازار معتبر نیست.");

  let movers: any[] = [];
  try { movers = await getPhoneMarketMapRows(); } catch { /* keep a valid partial index overview */ }

  const positive = movers.filter((row) => row.change_pct > 0).length;
  const negative = movers.filter((row) => row.change_pct < 0).length;
  const indexValue = Number(overview.indexLastValue ?? overview.tedpix ?? 0);
  const indexChange = Number(overview.indexChange ?? 0);
  if (!Number.isFinite(indexValue) || indexValue <= 0) throw new Error("مقدار شاخص کل از پاسخ TSETMC معتبر نیست.");
  const indexChangePct = indexValue > indexChange && indexValue > 0
    ? (indexChange / (indexValue - indexChange)) * 100
    : Number(overview.indexChangePercent ?? 0);

  return {
    data_mode: movers.length > 0 ? "phone_live_market" : "phone_live_market_partial",
    source: "TSETMC", received_at: new Date().toISOString(),
    index: { value: indexValue, change_pct: indexChangePct },
    market_status: overview.marketState ?? overview.marketStatus ?? "نامشخص",
    breadth: { positive, negative }, real_money_flow: null, total_value_traded: null,
    monitor: {
      top_gainers: [...movers].sort((a, b) => b.change_pct - a.change_pct).slice(0, 5),
      top_losers: [...movers].sort((a, b) => a.change_pct - b.change_pct).slice(0, 5),
    },
    map_count: movers.length,
  };
}
