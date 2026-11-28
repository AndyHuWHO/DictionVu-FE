// components/media/MediaMetadataPanel.tsx
import { memo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MediaItem } from "@/redux/features/mediaUpload/types";
import { VisitUserProfile } from "@/redux/apis/types/visitUserProfile";
import { useSearchAction } from "@/hooks/useSearchAction";

type Props = {
  media: MediaItem;
  userProfile?: VisitUserProfile;
};

function MediaMetadataPanel({ media, userProfile }: Props) {
  const { performSearch } = useSearchAction();

  const handleWordPress = (word: string) => {
    performSearch(word, false);
  };
  return (
    <View style={styles.container}>
      <Text style={styles.username}>
        @{userProfile?.profileName || "unknown"}
      </Text>

      {!!media.description?.trim() && (
        <Text style={styles.description}>{media.description}</Text>
      )}

      {!!media.words?.length && (
        <View style={styles.wordsContainer}>
          {media.words.map((word, index) => (
            <TouchableOpacity
              key={index}
              style={styles.wordChip}
              onPress={() => handleWordPress(word)}
              activeOpacity={0.7}
            >
              <Text style={styles.wordText}>{word}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {!!media.tags?.length && (
        <Text style={[styles.tagLine, { color: "#ffffffff", marginTop: 8 }]}>
          {media.tags.map((tag) => `#${tag}`).join(" ")}
        </Text>
      )}
    </View>
  );
}

export default memo(MediaMetadataPanel);

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 20,
    left: 15,
    right: 80,
  },
  username: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 6,
  },
  description: {
    color: "#fff",
    fontSize: 15,
    marginBottom: 6,
  },
  tagLine: {
    color: "#ccc",
    fontSize: 16,
    marginBottom: 6,
  },

  wordsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 6,
    marginBottom: 6,
    gap: 6,
  },
  wordChip: {
    backgroundColor: "#ff9d00ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  wordText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
