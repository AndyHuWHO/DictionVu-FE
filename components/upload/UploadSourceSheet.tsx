import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  onCamera: () => void;
  onLibrary: () => void;
  onCancel: () => void;
};

export default function UploadSourceSheet({ onCamera, onLibrary, onCancel }: Props) {
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Pressable
        style={styles.backdrop}
        onPress={onCancel}
        accessible={false}
        importantForAccessibility="no"
      />
      <View style={[styles.sheet, { paddingBottom: Math.max(bottom, 16) }]}>
        <Pressable style={[styles.option, styles.optionDivider]} accessibilityRole="button" onPress={onCamera}>
          <Text style={styles.optionText}>Use camera</Text>
        </Pressable>
        <Pressable style={styles.option} accessibilityRole="button" onPress={onLibrary}>
          <Text style={styles.optionText}>Choose from library</Text>
        </Pressable>
        <Pressable style={[styles.option, styles.cancelDivider]} accessibilityRole="button" onPress={onCancel}>
          <Text style={styles.optionText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
    zIndex: 10,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  option: {
    minHeight: 52,
    justifyContent: "center",
    paddingVertical: 20,
  },
  optionText: {
    color: "#111",
    fontSize: 16,
    alignSelf: "center",
  },
  optionDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#dadada",
  },
  cancelDivider: {
    borderTopWidth: 10,
    borderTopColor: "#fcfcfc",
  },
});
