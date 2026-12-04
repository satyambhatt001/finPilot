import { authenticate, useBiometricStore } from "@/store/biometricStore";
import { Feather } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  AppStateStatus,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Re-lock only after the app has been in the background this long, so quick
// trips to the camera / photo picker / another app don't force a re-unlock.
const RELOCK_AFTER_MS = 60_000;

export function BiometricLockGate({ children }: { children: React.ReactNode }) {
  const enabled = useBiometricStore((s) => s.enabled);
  const hydrated = useBiometricStore((s) => s.hydrated);
  const hydrate = useBiometricStore((s) => s.hydrate);

  const [locked, setLocked] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  const unlock = useCallback(async () => {
    if (authenticating) return;
    setAuthenticating(true);
    try {
      const ok = await authenticate("Unlock finPilot");
      if (ok) setLocked(false);
    } finally {
      setAuthenticating(false);
    }
  }, [authenticating]);

  // Prompt straight away on launch when the lock is on.
  useEffect(() => {
    if (hydrated && enabled && locked) unlock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, enabled]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state: AppStateStatus) => {
      if (state === "background") {
        backgroundedAt.current = Date.now();
      } else if (state === "active" && backgroundedAt.current) {
        const away = Date.now() - backgroundedAt.current;
        backgroundedAt.current = null;
        if (useBiometricStore.getState().enabled && away > RELOCK_AFTER_MS) {
          setLocked(true);
          unlock();
        }
      }
    });
    return () => sub.remove();
  }, [unlock]);

  if (!hydrated) return null;
  if (!enabled || !locked) return <>{children}</>;

  return (
    <View className="flex-1 bg-brand-bg items-center justify-center px-8">
      <Image
        source={require("../assets/images/finpilot-mark.png")}
        style={{ width: 72, height: 72, marginBottom: 20 }}
      />
      <Text className="text-brand-text-primary text-2xl font-bold mb-2">
        finPilot is locked
      </Text>
      <Text className="text-brand-text-secondary text-sm text-center mb-10">
        Unlock with Face ID, Touch ID or your fingerprint to see your money.
      </Text>
      <TouchableOpacity
        onPress={unlock}
        disabled={authenticating}
        className="flex-row items-center bg-brand-blue rounded-full px-6 py-3.5"
      >
        <Feather name="unlock" size={16} color="#FFFFFF" />
        <Text className="text-white font-semibold text-base ml-2">
          {authenticating ? "Waiting…" : "Unlock"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
