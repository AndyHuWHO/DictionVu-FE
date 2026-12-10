// app/(modals)/upload/capture.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  InteractionManager,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
  type CameraType,
} from "expo-camera";
import { useFocusEffect, useRouter } from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import { useIsFocused } from "@react-navigation/native";
import UploadControls from "@/components/upload/UploadControls";
import { fmtMMSS } from "@/utils/fmtMMSS";

const MAX_SECONDS = 15;

export default function UploadCaptureScreen() {
  const [cameraPermission, requestCameraPermission, getCameraPermission] =
    useCameraPermissions();
  const [micPermission, requestMicPermission, getMicPermission] =
    useMicrophonePermissions();

  const [facing, setFacing] = useState<CameraType>("back");
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const cameraRef = useRef<CameraView>(null);
  const cancelRef = useRef(false);
  const recordingInProgress = useRef(false);
  const router = useRouter();
  const isFocused = useIsFocused();

  const permissionsLoaded = cameraPermission !== null && micPermission !== null;
  const hasCapturePermissions =
    cameraPermission?.granted === true && micPermission?.granted === true;
  const showCamera = isFocused && hasCapturePermissions;
  const canUseCamera = showCamera && isCameraReady;
  const recordDisabled = !canUseCamera || isFinishing;
  const flipDisabled = !canUseCamera || isRecording || isFinishing;

  useEffect(() => {
    if (!showCamera) setIsCameraReady(false);
  }, [showCamera]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        cancelRef.current = true;
      };
    }, []),
  );

  useEffect(() => {
    if (!isFocused) return;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void Promise.all([getCameraPermission(), getMicPermission()]).catch(
          (error) => console.warn("Could not refresh capture permissions", error),
        );
      }
    });

    return () => subscription.remove();
  }, [isFocused, getCameraPermission, getMicPermission]);

  useEffect(() => {
    if (!isRecording || isFinishing || !isFocused) return;

    const timer = setInterval(() => {
      setElapsedSec((seconds) => Math.min(seconds + 1, MAX_SECONDS));
    }, 1000);

    return () => clearInterval(timer);
  }, [isRecording, isFinishing, isFocused]);

  const handleClose = () => {
    cancelRef.current = true;
    if (recordingInProgress.current && !isFinishing) {
      try {
        cameraRef.current?.stopRecording();
      } catch (error) {
        console.warn("Could not stop recording on close", error);
      }
    }
    router.dismiss();
  };

  const handlePermissionPress = async (
    canAskAgain: boolean,
    requestPermission: () => Promise<unknown>,
  ) => {
    try {
      if (canAskAgain) {
        await requestPermission();
      } else {
        await Linking.openSettings();
      }
    } catch (error) {
      console.warn("Could not open permission controls", error);
      Alert.alert(
        "Couldn’t update access",
        "You can check Camera and Microphone access in Settings.",
      );
    }
  };

  const startRecording = async () => {
    const camera = cameraRef.current;
    if (!camera || !canUseCamera || recordingInProgress.current) return;

    cancelRef.current = false;
    recordingInProgress.current = true;
    setElapsedSec(0);
    setIsRecording(true);

    try {
      const video = await camera.recordAsync({ maxDuration: MAX_SECONDS });
      if (cancelRef.current || !video?.uri) return;
      setIsFinishing(true);

      await new Promise<void>((resolve) => {
        InteractionManager.runAfterInteractions(() => resolve());
      });
      if (cancelRef.current) return;

      router.push({
        pathname: "/(modals)/upload/preview",
        params: { contentUri: video.uri, type: "video" },
      });
    } catch (error) {
      if (!cancelRef.current) {
        console.error("Recording error:", error);
        Alert.alert("Error", "Video recording failed.");
      }
    } finally {
      recordingInProgress.current = false;
      setIsRecording(false);
      setIsFinishing(false);
      setElapsedSec(0);
    }
  };

  const stopRecording = () => {
    const camera = cameraRef.current;
    if (!camera || !isRecording || isFinishing) return;

    try {
      camera.stopRecording();
      setIsFinishing(true);
    } catch (error) {
      console.error("Could not stop recording", error);
      Alert.alert("Couldn’t stop recording", "Try pressing Stop again.");
    }
  };

  return (
    <View style={styles.container}>
      {showCamera && (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          zoom={0}
          mode="video"
          videoQuality="720p"
          mute={false}
          autofocus="on"
          onCameraReady={() => setIsCameraReady(true)}
        />
      )}

      {!hasCapturePermissions && (
        <View style={styles.permissionContainer}>
          <Text accessibilityRole="header" style={styles.permissionTitle}>
            Get ready to record
          </Text>
          <Text style={styles.permissionText}>
            {permissionsLoaded
              ? "Enable camera and microphone access to record a video with sound."
              : "Checking camera and microphone access…"}
          </Text>

          {cameraPermission && !cameraPermission.granted && (
            <TouchableOpacity
              style={styles.permissionButton}
              accessibilityRole="button"
              onPress={() =>
                handlePermissionPress(
                  cameraPermission.canAskAgain,
                  requestCameraPermission,
                )
              }
            >
              <View style={styles.permissionIcon}>
                <Feather name="camera" size={19} color="#b8e5f5" />
              </View>
              <Text style={styles.permissionButtonText}>
                {cameraPermission.canAskAgain
                  ? "Enable Camera"
                  : "Access Camera"}
              </Text>
              <Feather name="chevron-right" size={18} color="#a4abb4" />
            </TouchableOpacity>
          )}

          {micPermission && !micPermission.granted && (
            <TouchableOpacity
              style={styles.permissionButton}
              accessibilityRole="button"
              onPress={() =>
                handlePermissionPress(
                  micPermission.canAskAgain,
                  requestMicPermission,
                )
              }
            >
              <View style={styles.permissionIcon}>
                <Feather name="mic" size={19} color="#b8e5f5" />
              </View>
              <Text style={styles.permissionButtonText}>
                {micPermission.canAskAgain
                  ? "Enable Microphone"
                  : "Access Microphone"}
              </Text>
              <Feather name="chevron-right" size={18} color="#a4abb4" />
            </TouchableOpacity>
          )}
        </View>
      )}

      <TouchableOpacity
        style={styles.closeButton}
        onPress={handleClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
      >
        <Feather name="x" size={28} style={styles.closeButtonIcon} />
      </TouchableOpacity>

      <View style={styles.timerBadge}>
        <Text style={styles.timerText}>
          {fmtMMSS(elapsedSec)}/{fmtMMSS(MAX_SECONDS)}
        </Text>
      </View>

      <UploadControls
        isRecording={isRecording}
        flipDisabled={flipDisabled}
        recordDisabled={recordDisabled}
        onFlip={() => setFacing((side) => (side === "back" ? "front" : "back"))}
        onRecordStart={startRecording}
        onRecordStop={stopRecording}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  closeButton: {
    position: "absolute",
    top: 40,
    padding: 20,
  },
  closeButtonIcon: {
    color: "#fff",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 12,
    paddingBottom: 100,
  },
  permissionTitle: {
    color: "#fff",
    fontSize: 29,
    fontWeight: "700",
    textAlign: "center",
  },
  permissionText: {
    color: "#b8bdc5",
    fontSize: 16,
    lineHeight: 23,
    maxWidth: 300,
    textAlign: "center",
    marginBottom: 12,
  },
  permissionButton: {
    width: "100%",
    maxWidth: 320,
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "#15181e",
    borderColor: "#353b45",
    borderWidth: 1,
    borderRadius: 16,
  },
  permissionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#23333e",
    alignItems: "center",
    justifyContent: "center",
  },
  permissionButtonText: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  timerBadge: {
    position: "absolute",
    bottom: 140,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.6)",
    zIndex: 12,
  },
  timerText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});
