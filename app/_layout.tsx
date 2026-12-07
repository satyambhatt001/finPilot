import { queryClient } from "@/lib/query/client";
import { ClerkProvider } from "@/lib/mock/clerk";
import "@/lib/mock/webAlert";
import { QueryClientProvider } from "@tanstack/react-query";
import { Slot } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";

// Frontend-only build: sign-in, data and AI are simulated in the browser,
// so no .env keys are needed.
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ClerkProvider>
          <Slot />
        </ClerkProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
