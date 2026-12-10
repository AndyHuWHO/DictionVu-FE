import { useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import UploadSourceSheet from "@/components/upload/UploadSourceSheet";

export default function UploadSourceScreen() {
  const router = useRouter();
  const pickerInProgress = useRef(false);
  const [showPickerBackdrop, setShowPickerBackdrop] = useState(false);

  const close = () => {
    if (!pickerInProgress.current) router.back();
  };

  const openCamera = () => {
    if (pickerInProgress.current) return;
    router.replace("/(modals)/upload/capture");
  };

  const chooseFromLibrary = async () => {
    if (pickerInProgress.current) return;

    pickerInProgress.current = true;
    setShowPickerBackdrop(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "videos",
        allowsEditing: true,
        videoMaxDuration: 15,
        quality: 0.7,
        presentationStyle:
          ImagePicker.UIImagePickerPresentationStyle.FULL_SCREEN,
        videoExportPreset: ImagePicker.VideoExportPreset.HighestQuality,
      });

      const asset = result.canceled ? undefined : result.assets[0];

      if (!asset) {
        router.back();
        return;
      }

      router.replace({
        pathname: "/(modals)/upload/preview",
        params: {
          contentUri: asset.uri,
          type: asset.type,
        },
      });
    } catch {
      setShowPickerBackdrop(false);
      Alert.alert("Couldn’t open video", "Please try choosing a video again.");
    } finally {
      pickerInProgress.current = false;
    }
  };

  if (showPickerBackdrop) {
    return <View style={styles.pickerBackdrop} />;
  }

  return (
    <View style={styles.container}>
      <UploadSourceSheet
        onCamera={openCamera}
        onLibrary={chooseFromLibrary}
        onCancel={close}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
});
