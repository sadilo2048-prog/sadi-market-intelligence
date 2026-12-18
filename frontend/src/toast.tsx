import { createContext, useCallback, useContext, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Txt } from "@/src/ui";
import { colors, radius, spacing } from "@/src/theme";

type Kind = "ok" | "error";
const Ctx = createContext<(msg: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<{ msg: string; kind: Kind } | null>(null);
  const timer = useRef<any>(null);
  const insets = useSafeAreaInsets();
  const show = useCallback((msg: string, kind: Kind = "ok") => {
    setT({ msg, kind });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), 3200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {t && (
        <View pointerEvents="none" style={[styles.wrap, { top: insets.top + spacing.sm }]}>
          <Animated.View entering={FadeInUp} exiting={FadeOutUp} testID="toast"
            style={[styles.toast, { borderColor: t.kind === "ok" ? colors.brand : colors.error }]}>
            <Txt style={styles.text}>{t.msg}</Txt>
          </Animated.View>
        </View>
      )}
    </Ctx.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: spacing.lg, right: spacing.lg },
  toast: { backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  text: { color: colors.onSurface, textAlign: "center" },
});
