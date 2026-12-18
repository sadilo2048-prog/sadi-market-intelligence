// Design tokens (keys match the "color" block of /app/design_guidelines.json).
// Sadi ships one premium dark theme (black + gold + glass).
import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";
const dark = {
  surface: "#0a0a0a", onSurface: "#ffffff", surfaceSecondary: "#151515", onSurfaceSecondary: "#e0e0e0",
  surfaceTertiary: "#1f1f1f", onSurfaceTertiary: "#cccccc", surfaceInverse: "#f8f8f8", onSurfaceInverse: "#0a0a0a",
  muted: "#888888", brand: "#d4af37", onBrand: "#0a0a0a", brandPrimary: "#c5a059", onBrandPrimary: "#0a0a0a",
  brandSecondary: "#8c7335", onBrandSecondary: "#ffffff", brandTertiary: "#332b14", onBrandTertiary: "#d4af37",
  success: "#2e7d32", onSuccess: "#ffffff", successText: "#5fbf64", warning: "#f57f17", onWarning: "#000000",
  error: "#c62828", onError: "#ffffff", errorText: "#ef5350", info: "#455a64", onInfo: "#ffffff",
  border: "#2a2a2a", borderStrong: "#c5a059", divider: "#1f1f1f",
  glass: "rgba(21,21,21,0.62)", glassBorder: "rgba(212,175,55,0.22)", overlay: "rgba(0,0,0,0.7)",
};
export type ThemeColors = typeof dark;
export const defaultScheme = "dark" satisfies ColorScheme;
export const themes: { light: ThemeColors; dark?: ThemeColors } = { light: dark, dark };
export function setColorScheme(scheme: ColorScheme | null) { Appearance.setColorScheme?.(scheme ?? "unspecified"); }
setColorScheme("dark");
export const colors = dark;
export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  useColorScheme();
  return { scheme: "dark", colors: dark };
}
export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };
export const font = { regular: "Vazirmatn", medium: "Vazirmatn-Medium", bold: "Vazirmatn-Bold" };
