// app/(modals)/upload/preview.tsx
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useIsFocused } from "@react-navigation/native";
import { useEvent } from "expo";
import { View, TouchableOpacity, Text, Alert, StyleSheet } from "react-native";
import * as VideoThumbnails from "expo-video-thumbnails";
import Slider from "@react-native-community/slider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { fitFromWH } from "@/utils/videoFit";
import { fmtMMSS } from "@/utils/fmtMMSS";
import { setStatusBarStyle } from "expo-status-bar";

export default function PreviewScreen() {
  const { contentUri } = useLocalSearchParams<{ contentUri: string }>();
  const router = useRouter();
  const isFocused = useIsFocused();
  const [thumbnail, setThumbnail] = useState<{
    uri: string;
    width: number;
    height: number;
  } | null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSliding, setIsSliding] = useState(false);
  const pausedByUser = useRef(false);
  const contentFit = thumbnail
    ? fitFromWH(thumbnail.width, thumbnail.height)
    : "contain";

  const player = useVideoPlayer(contentUri, (player) => {
    player.loop = true;
  });
  const { isPlaying } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  const togglePlayback = () => {
    pausedByUser.current = isPlaying;
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  };

  const hasDuration = Number.isFinite(duration) && duration > 0;

  const handleNext = () => {
    if (!contentUri) {
      Alert.alert("Missing media", "No media URI provided.");
      router.back();
      return;
    }
    if (!thumbnail || !hasDuration) return;

    router.push({
      pathname: "/(modals)/upload/edit",
      params: {
        contentUri,
        thumbnailUri: thumbnail.uri,
        thumbnailWidth: String(thumbnail.width),
        thumbnailHeight: String(thumbnail.height),
        durationSeconds: duration,
      },
    });
  };

  useEffect(() => {
    if (!contentUri) {
      Alert.alert("Missing media", "No media URI provided.");
      router.back();
      return;
    }

    const generateThumbnail = async () => {
      try {
        const { uri, width, height } =
          await VideoThumbnails.getThumbnailAsync(contentUri, { time: 1 });
        setThumbnail({ uri, width, height });
      } catch (error) {
        console.warn(error);
        Alert.alert(
          "Couldn’t prepare thumbnail",
          "Go back and try opening the clip again.",
        );
      }
    };

    void generateThumbnail();
  }, [contentUri, router]);

  useEffect(() => {
    const subscription = player.addListener("sourceLoad", ({ duration }) => {
      setDuration(duration);
    });

    if (player.duration > 0) {
      setDuration(player.duration);
    }

    return () => subscription.remove();
  }, [player]);

  // Clean up native player calls before Expo releases the player on unmount.
  useLayoutEffect(() => {
    if (!isFocused || isSliding) return;

    const subscription = player.addListener("timeUpdate", ({ currentTime }) => {
      setProgress(currentTime);
    });
    player.timeUpdateEventInterval = 0.1;

    return () => {
      subscription.remove();
      player.timeUpdateEventInterval = 0;
    };
  }, [player, isFocused, isSliding]);

  useLayoutEffect(() => {
    if (!isFocused) return;

    if (!pausedByUser.current) player.replay();

    return () => {
      player.pause();
    };
  }, [player, isFocused]);

  useFocusEffect(() => {
    setStatusBarStyle("light");
    return () => {
      setStatusBarStyle("auto");
    };
  });

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => router.back()}
        accessibilityLabel="Close"
      >
        <Ionicons
          name="chevron-back"
          size={28}
          style={styles.closeButtonIcon}
        />
      </TouchableOpacity>
      <Text style={styles.previewTag}>Preview</Text>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls={false}
        contentFit={contentFit}
      />
      <View style={styles.playbackControls}>
        <TouchableOpacity
          style={styles.playbackButton}
          onPress={togglePlayback}
          disabled={duration <= 0}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause video" : "Play video"}
        >
          <Ionicons name={isPlaying ? "pause" : "play"} size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.timeText}>{fmtMMSS(progress)}</Text>
        <Slider
          style={styles.progressSlider}
          minimumValue={0}
          maximumValue={duration || 1}
          value={progress}
          disabled={duration <= 0}
          accessibilityLabel="Video position"
          minimumTrackTintColor="#fff"
          maximumTrackTintColor="rgba(255, 255, 255, 0.45)"
          thumbImage={require("../../../assets/images/slider-thumb.png")}
          onSlidingStart={() => setIsSliding(true)}
          onSlidingComplete={(value) => {
            player.currentTime = value;
            setProgress(value);
            setIsSliding(false);
          }}
          onValueChange={setProgress}
        />
        <Text style={styles.timeText}>{fmtMMSS(duration)}</Text>
      </View>
      <TouchableOpacity
        style={styles.nextButton}
        onPress={handleNext}
        disabled={!thumbnail || !hasDuration}
        accessibilityLabel="Next"
        activeOpacity={0.8}
      >
        <Text style={styles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  previewTag: {
    position: "absolute",
    top: 60,
    alignSelf: "center",
    zIndex: 20,
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
    // backgroundColor: "rgba(0,0,0,0.4)",
    // paddingHorizontal: 20,
    paddingVertical: 6,
    // borderRadius: 16,
    overflow: "hidden",
  },
  closeButton: {
    position: "absolute",
    top: 60,
    left: 20,
    zIndex: 30,
    padding: 5,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
  },
  closeButtonIcon: {
    color: "#fff",
  },
  playbackControls: {
    position: "absolute",
    bottom: 106,
    left: 16,
    right: 16,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    borderRadius: 14,
  },
  playbackButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  timeText: {
    color: "#fff",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  progressSlider: {
    flex: 1,
    height: 44,
  },
  video: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#000",
    borderRadius: 0,
  },
  nextButton: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    backgroundColor: "#FF004F",
    paddingHorizontal: 38,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  nextButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 1,
  },
});
