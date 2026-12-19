import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "sadi-market-watchlist-v1";

export type WatchlistItem = { symbol: string };

export async function getWatchlist(): Promise<WatchlistItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.symbol === "string" && item.symbol.trim())
      .map((item) => ({ symbol: item.symbol.trim() }));
  } catch {
    return [];
  }
}

export async function addToWatchlist(symbol: string): Promise<WatchlistItem[]> {
  const normalized = symbol.trim();
  if (!normalized) throw new Error("نماد نامعتبر است.");
  const current = await getWatchlist();
  if (!current.some((item) => item.symbol === normalized)) {
    current.push({ symbol: normalized });
    await AsyncStorage.setItem(KEY, JSON.stringify(current));
  }
  return current;
}

export async function removeFromWatchlist(symbol: string): Promise<WatchlistItem[]> {
  const current = (await getWatchlist()).filter((item) => item.symbol !== symbol);
  await AsyncStorage.setItem(KEY, JSON.stringify(current));
  return current;
}
