// app/(modals)/upload/_layout.tsx
import { Stack } from "expo-router";
import { UploadDraftProvider } from "@/context/UploadDraftContext";

export default function UploadLayout() {
  return (
    <UploadDraftProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="capture"
          options={{
            contentStyle: { backgroundColor: "#000" },
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="preview"
          options={{
            // statusBarStyle: "light",
            contentStyle: { backgroundColor: "#000" },
          }}
        />
        <Stack.Screen
          name="edit"
          options={{
            // statusBarStyle: "dark",
            contentStyle: { backgroundColor: "#fff" },
          }}
        />
      </Stack>
    </UploadDraftProvider>
  );
}
