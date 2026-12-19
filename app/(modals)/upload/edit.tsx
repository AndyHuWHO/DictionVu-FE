// app/(modals)/upload/edit.tsx
import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Switch,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useDispatch, useSelector } from "react-redux";
import type { MediaMetadata } from "@/redux/features/mediaUpload/types";
import { uploadMediaThunk } from "@/redux/features/mediaUpload/mediaUploadThunks";
import { RootState, AppDispatch } from "@/redux/store";
import { File } from "expo-file-system";
import { useUploadDraft } from "@/context/UploadDraftContext";


export default function EditMediaScreen() {
  const {
    contentUri,
    thumbnailUri,
    thumbnailWidth,
    thumbnailHeight,
    durationSeconds: rawDurationSeconds,
  } = useLocalSearchParams<{
    contentUri: string;
    thumbnailUri: string;
    thumbnailWidth?: string;
    thumbnailHeight?: string;
    durationSeconds?: string;
  }>();
  const router = useRouter();

  const { draft, setDraft } = useUploadDraft();
  const { description, wordInput, words, tagInput, tags, isPublic } = draft;

  const MAX_DESCRIPTION_LENGTH = 100;
  const MAX_RELATED_WORDS = 5;
  const MAX_TAGS = 5;

  const wordLimitReached = words.length >= MAX_RELATED_WORDS;
  const tagLimitReached = tags.length >= MAX_TAGS;
  const [fileSizeBytes, setFileSizeBytes] = useState<number | null>(null);
  // const [isInputFocused, setIsInputFocused] = useState(false);

  const dispatch = useDispatch<AppDispatch>();
  const uploadStatus = useSelector(
    (state: RootState) => state.mediaUpload.status
  );

  const durationSeconds = Number(rawDurationSeconds);

  useFocusEffect(() => {
    setStatusBarStyle("dark");
    return () => {
      setStatusBarStyle("auto");
    };
  });

  useEffect(() => {
    if (!contentUri) {
      Alert.alert("Missing media", "No media URI provided.");
      router.back();
      return;
    }

    (async () => {
      try {
        const file = new File(contentUri as string);
        const info = file.info();

        if (info.exists && info.size != null) {
          setFileSizeBytes(info.size);
          console.log("File size:", info.size, "bytes");
        } else {
          console.warn("Could not retrieve file size");
        }
      } catch (err) {
        console.error("Error retrieving file info:", err);
      }
    })();
  }, [contentUri, thumbnailUri]);

  const addWord = () => {
    setDraft((prev) => {
      const word = prev.wordInput.trim().replaceAll(" ", "").toLowerCase();
      if (!word || prev.words.length >= MAX_RELATED_WORDS || prev.words.includes(word)) {
        return prev;
      }

      return {
        ...prev,
        words: [...prev.words, word],
        wordInput: "",
      };
    });
  };

  const addTag = () => {
    setDraft((prev) => {
      const tag = prev.tagInput.trim().toLowerCase();
      if (!tag || prev.tags.length >= MAX_TAGS || prev.tags.includes(tag)) {
        return prev;
      }

      return {
        ...prev,
        tags: [...prev.tags, tag],
        tagInput: "",
      };
    });
  };

  const removeWord = (wordToRemove: string) => {
    setDraft((prev) => ({
      ...prev,
      words: prev.words.filter((word) => word !== wordToRemove),
    }));
  };

  const removeTag = (tagToRemove: string) => {
    setDraft((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleConfirm = () => {
    const width = Number(thumbnailWidth);
    const height = Number(thumbnailHeight);

    if (
      !contentUri ||
      !thumbnailUri ||
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0
    ) {
      Alert.alert("Thumbnail unavailable", "Go back to Preview and try again.");
      return;
    }

    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      Alert.alert("Video duration unavailable", "Go back to Preview and reopen the clip.");
      return;
    }

    if (durationSeconds > 30) {
      Alert.alert("Video is too long", "Choose a video that's 30 seconds or shorter.");
      return;
    }

    if (fileSizeBytes === null || !Number.isFinite(fileSizeBytes) || fileSizeBytes <= 0) {
      Alert.alert("Video file unavailable", "Go back and select or record the video again.");
      return;
    }

    if (fileSizeBytes > 20_000_000) {
      Alert.alert(
        "Video is too large",
        `This video is ${fileSizeBytes / 1_000_000} MB. The upload limit is 20 MB.`,
      );
      return;
    }

    const pendingWord = wordInput.trim().replaceAll(" ", "").toLowerCase();
    const relatedWords =
      pendingWord && !words.includes(pendingWord)
        ? [...words, pendingWord]
        : words;

    if (relatedWords.length === 0) {
      Alert.alert("Missing related words", "Please add at least one related word.");
      return;
    }

    if (relatedWords.length > MAX_RELATED_WORDS) {
      Alert.alert("Word limit reached", `You can add up to ${MAX_RELATED_WORDS} related words.`);
      return;
    }

    const pendingTag = tagInput.trim().toLowerCase();
    const relatedTags =
      pendingTag && !tags.includes(pendingTag)
        ? [...tags, pendingTag]
        : tags;

    if (relatedTags.length > MAX_TAGS) {
      Alert.alert("Tag limit reached", `You can add up to ${MAX_TAGS} tags.`);
      return;
    }

    const metadata: MediaMetadata = {
      description,
      words: relatedWords,
      tags: relatedTags,
      durationSeconds,
      fileSizeBytes,
      visibility: isPublic ? "PUBLIC" : "PRIVATE",
      width,
      height,
    };

    const localUris = { contentUri, thumbnailUri };

    dispatch(uploadMediaThunk({ metadata, localUris }));

    router.dismissTo("/(tabs)/vu");
  };

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: "#fff",
      }}
      edges={["top", "bottom"]} 
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
            contentInsetAdjustmentBehavior="automatic"
            // alwaysBounceVertical={false}
            // horizontal={true}
          >
            {/* <StatusBar style="dark" /> */}

            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => router.back()}
                accessibilityLabel="Close"
              >
                <Ionicons name="chevron-back" size={28} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirm}
                style={styles.topUploadButton}
                activeOpacity={0.85}
              >
                <Text style={styles.topUploadButtonText}>Upload</Text>
              </TouchableOpacity>
            </View>

            {/* ───── FORM ───── */}
            <View style={styles.formSection}>
              <View style={styles.descriptionRow}>
                <View style={styles.descriptionContainer}>
                  <TextInput
                    style={styles.descriptionInput}
                    placeholder="Write a description..."
                    placeholderTextColor="#999"
                    value={description}
                    onChangeText={(text) =>
                      setDraft((prev) => ({ ...prev, description: text }))
                    }
                    maxLength={MAX_DESCRIPTION_LENGTH}
                    multiline
                    scrollEnabled
                  />

                  <Text
                    style={[
                      styles.descriptionCount,
                      description.length > MAX_DESCRIPTION_LENGTH - 10 && {
                        color: "red",
                      },
                    ]}
                  >
                    {description.length}/{MAX_DESCRIPTION_LENGTH} characters
                  </Text>
                </View>

                {thumbnailUri && (
                  <TouchableOpacity
                    style={styles.thumbnailWrapper}
                    onPress={() => router.back()}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Preview video"
                  >
                    <Image
                      source={{ uri: thumbnailUri }}
                      style={styles.thumbnail}
                      resizeMode="cover"
                    />
                    <View style={styles.thumbnailOverlay}>
                      <Ionicons name="play" size={12} color="#fff" />
                      <Text style={styles.thumbnailPreviewText}>Preview</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>

              {/* Word input */}
              <View style={styles.wordRow}>
                <TextInput
                  style={styles.wordInput}
                  placeholder={wordLimitReached ? "Word limit reached" : "Add a related word"}
                  placeholderTextColor="#999"
                  value={wordInput}
                  editable={!wordLimitReached}
                  autoCapitalize="none"
                  onChangeText={(text) =>
                    setDraft((prev) => ({ ...prev, wordInput: text }))
                  }
                  onSubmitEditing={addWord}
                  maxLength={20}
                />
                <TouchableOpacity
                  onPress={addWord}
                  disabled={wordLimitReached}
                  accessibilityState={{ disabled: wordLimitReached }}
                  style={[
                    styles.addButton,
                    wordLimitReached && styles.addButtonDisabled,
                  ]}
                >
                  <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>
              </View>

              {/* Word chips */}
              <View style={styles.wordChipContainer}>
                {words.map((word) => (
                  <TouchableOpacity
                    key={word}
                    style={styles.wordChip}
                    onPress={() => removeWord(word)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.wordChipText}>${word} ×</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Tag input */}
              <View style={styles.wordRow}>
                <TextInput
                  style={styles.wordInput}
                  placeholder={tagLimitReached ? "Tag limit reached" : "Add a related tag"}
                  placeholderTextColor="#999"
                  value={tagInput}
                  editable={!tagLimitReached}
                  autoCapitalize="none"
                  onChangeText={(text) =>
                    setDraft((prev) => ({ ...prev, tagInput: text }))
                  }
                  onSubmitEditing={addTag}
                  maxLength={20}
                />
                <TouchableOpacity
                  onPress={addTag}
                  disabled={tagLimitReached}
                  accessibilityState={{ disabled: tagLimitReached }}
                  style={[
                    styles.addButton,
                    styles.tagBackground,
                    tagLimitReached && styles.addButtonDisabled,
                  ]}
                >
                  <Text style={[styles.addButtonText]}>#Tag</Text>
                </TouchableOpacity>
              </View>

              {/* Tag chips */}
              <View style={styles.wordChipContainer}>
                {tags.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.wordChip, styles.tagBackground]}
                    onPress={() => removeTag(tag)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.wordChipText}>#{tag} ×</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {/* ───── SETTINGS ───── */}
              <View style={styles.visibilityToggle}>
                <Text style={styles.toggleLabel}>
                  {isPublic ? "Public" : "Private"}
                </Text>

                <Switch
                  value={isPublic}
                  onValueChange={(value) =>
                    setDraft((prev) => ({ ...prev, isPublic: value }))
                  }
                  thumbColor="#fff"
                  trackColor={{ false: "#ccc", true: "#02b881ff" }}
                  style={{ transform: [{ scale: 0.8 }] }}
                />
              </View>
            </View>

            {/* ───── ACTION ───── */}
            {/* <TouchableOpacity
              onPress={handleConfirm}
              style={styles.uploadButton}
              activeOpacity={0.85}
            >
              <Text style={styles.uploadButtonText}>Confirm Upload</Text>
            </TouchableOpacity> */}
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
  },
  formSection: {
    marginBottom: 28,
  },
  descriptionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 16,
    marginTop: 34,
  },
  descriptionContainer: {
    flex: 1,
    minWidth: 0,
  },
  descriptionInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
    textAlignVertical: "top",
    padding: 0,
  },
  descriptionCount: {
    fontSize: 12,
    color: "#999",
    textAlign: "right",
    marginTop: 4,
  },
  thumbnailWrapper: {
    width: "40%",
    aspectRatio: 3 / 4,
    alignSelf: "flex-start",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  thumbnail: {
    width: "100%",
    height: "100%",
  },
  thumbnailOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 6,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  thumbnailPreviewText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "500",
  },
  wordRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 30,
    gap: 10,
  },
  wordInput: {
    flex: 1,
    fontSize: 16,
    borderBottomWidth: 1,
    borderColor: "#ddd",
    paddingVertical: 2,
    color: "#000",
  },
  addButton: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: "#f8aa00ff",
    borderRadius: 6,
  },
  addButtonDisabled: {
    backgroundColor: "#ccc",
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  wordChipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  wordChip: {
    backgroundColor: "#f8aa00ff",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagBackground: {
    backgroundColor: "#008df8ff",
  },
  wordChipText: {
    fontSize: 15,
    color: "#1f1f1f",
  },
  visibilityToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 30,
    marginBottom: 32,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
  },
  uploadButton: {
    backgroundColor: "#ff0050",
    paddingVertical: 14,
    borderRadius: 28,
    alignItems: "center",
    marginTop: 10,
    // position: "absolute",
    // bottom: 50,
    // alignSelf: "center",
    // paddingHorizontal: 40,
  },
  uploadButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  topUploadButton: {
    backgroundColor: "#ff0050",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: "center",
  },
  topUploadButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
});
