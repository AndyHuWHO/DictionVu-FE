// components/media/VideoItem.tsx
import { useEffect, useRef, useState, memo } from "react";
import {
  View,
  StyleSheet,
  TouchableWithoutFeedback,
  AppState,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import type { MediaItem } from "@/redux/features/mediaUpload/types";
import { useGetUserProfileQuery } from "@/redux/apis/visitProfileApi";
import MediaInteractionColumn from "./videoItemComponents/MediaInteractionColumn";
import { fitFromWH } from "@/utils/videoFit";
import MediaMetadataPanel from "./videoItemComponents/MediaMetadataPanel";
import PlayOverlay from "./videoItemComponents/PlayOverlay";

type Props = {
  media: MediaItem;
  isVisible: boolean;
  isTabFocused: boolean;
  height: number;
};

function VideoItem({ media, isVisible, isTabFocused, height }: Props) {
  const isActiveRow = isVisible && isTabFocused;
  const [pausedByUser, setPausedByUser] = useState(false);
  const shouldReplayOnNextActivation = useRef(true);
  const contentFit = fitFromWH(media.width ?? undefined, media.height ?? undefined);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const { data: userProfile } = useGetUserProfileQuery(media.authUserId);

  const player = useVideoPlayer(media.objectPresignedGetUrl, (player) => {
    player.loop = true;
  });

  useEffect(() => {
    console.log(media.height, media.width, contentFit);
  }, [media, contentFit]);

  useEffect(() => {
    if (!player) return;
    if (!isActiveRow || pausedByUser) return;
    player.playbackRate = playbackSpeed;
  }, [player, playbackSpeed, isActiveRow, pausedByUser]);

  // Restart when the row is selected again. Resume after a focus change.
  useEffect(() => {
    if (!isVisible) {
      player.pause();
      shouldReplayOnNextActivation.current = true;
      setPausedByUser(false);
      setPlaybackSpeed(1.0);
      return;
    }

    if (!isTabFocused || pausedByUser) {
      player.pause();
      return;
    }

    if (shouldReplayOnNextActivation.current) {
      shouldReplayOnNextActivation.current = false;
      player.replay();
      return;
    }

    player.play();
  }, [isVisible, isTabFocused, pausedByUser, player]);

  // Treat leaving the app like tapping Pause on the active video.
  useEffect(() => {
    if (!isActiveRow || pausedByUser) return;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        player.pause();
        setPausedByUser(true);
      }
    });

    return () => subscription.remove();
  }, [isActiveRow, pausedByUser, player]);

  const handleTogglePlay = () => {
    if (!isActiveRow) return;

    setPausedByUser((paused) => !paused);
  };

  return (
    <TouchableWithoutFeedback onPress={handleTogglePlay}>
      <View style={[styles.videoContainer, { height }]}>
        <VideoView
          style={styles.video}
          player={player}
          contentFit={contentFit}
          allowsPictureInPicture
          nativeControls={false}
        />

        <PlayOverlay visible={isActiveRow && pausedByUser} />
        <MediaInteractionColumn
          media={media}
          profileImageUrl={userProfile?.profileImageUrl}
          currentSpeed={playbackSpeed}
          onChangePlaybackSpeed={setPlaybackSpeed}
        />
        <MediaMetadataPanel media={media} userProfile={userProfile} />
      </View>
    </TouchableWithoutFeedback>
  );
}

export default memo(VideoItem);

const styles = StyleSheet.create({
  videoContainer: {
    position: "relative",
    backgroundColor: "#000",
  },
  video: {
    width: "100%",
    height: "100%",
  },
});
