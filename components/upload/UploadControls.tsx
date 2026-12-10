import { StyleSheet, TouchableOpacity, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

type Props = {
  isRecording: boolean;
  flipDisabled: boolean;
  recordDisabled: boolean;
  onFlip: () => void;
  onRecordStart: () => void;
  onRecordStop: () => void;
};

export default function UploadControls({
  isRecording,
  flipDisabled,
  recordDisabled,
  onFlip,
  onRecordStart,
  onRecordStop,
}: Props) {
  return (
    <View style={styles.controls}>
      <TouchableOpacity
        style={[styles.flipButton, flipDisabled && styles.disabled]}
        disabled={flipDisabled}
        accessibilityRole="button"
        accessibilityLabel="Flip camera"
        accessibilityState={{ disabled: flipDisabled }}
        onPress={onFlip}
      >
        <MaterialIcons name="flip-camera-ios" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.recordButton, recordDisabled && styles.disabled]}
        disabled={recordDisabled}
        accessibilityRole="button"
        accessibilityLabel={isRecording ? "Stop recording" : "Start recording"}
        accessibilityState={{ disabled: recordDisabled }}
        onPress={isRecording ? onRecordStop : onRecordStart}
        activeOpacity={0.9}
      >
        <MaterialIcons
          name={isRecording ? "radio-button-checked" : "radio-button-unchecked"}
          size={74}
          color="#fff"
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    position: "absolute",
    bottom: 40,
    left: 24,
    right: 24,
    minHeight: 74,
    alignItems: "center",
    justifyContent: "center",
  },
  flipButton: {
    position: "absolute",
    left: 0,
    backgroundColor: "#00000066",
    padding: 10,
    borderRadius: 50,
  },
  recordButton: {
    borderRadius: 50,
  },
  disabled: {
    opacity: 0.4,
  },
});
