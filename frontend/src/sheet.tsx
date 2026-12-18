import { Modal, Pressable, StyleSheet, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, font, radius, spacing } from "@/src/theme";
import { Txt } from "@/src/ui";

export function Sheet({ visible, onClose, title, children, testID }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode; testID?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} testID={`${testID}-backdrop`} />
      <View style={styles.sheet} testID={testID}>
        <View style={styles.handle} />
        <Txt weight="bold" style={{ fontSize: 18, marginBottom: spacing.md }}>{title}</Txt>
        <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}>
          {children}
        </KeyboardAwareScrollView>
      </View>
    </Modal>
  );
}

export function Field({ label, value, onChange, testID, hint }: { label: string; value: string; onChange: (s: string) => void; testID: string; hint?: string }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Txt style={{ color: colors.onSurfaceTertiary, fontSize: 12, marginBottom: spacing.xs }}>{label}</Txt>
      <TextInput testID={testID} value={value} onChangeText={(s) => onChange(s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[^\d.\-]/g, ""))}
        keyboardType="decimal-pad" placeholderTextColor={colors.muted} style={styles.input} />
      {hint ? <Txt style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{hint}</Txt> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.72)" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "88%", backgroundColor: colors.surfaceSecondary, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing.xl },
  handle: { width: 42, height: 4, borderRadius: 2, backgroundColor: colors.muted, alignSelf: "center", marginBottom: spacing.md },
  input: { color: colors.onSurface, backgroundColor: colors.surfaceTertiary, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontFamily: font.regular, textAlign: "right" },
});
