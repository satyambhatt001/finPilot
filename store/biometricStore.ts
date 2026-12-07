import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";

const STORAGE_KEY = "finpilot.biometricLock";

interface BiometricStore {
  enabled: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setEnabled: (value: boolean) => Promise<void>;
}

// Whether the user turned on "Biometric lock" in Profile. Stored on-device
// only (SecureStore), since it's a per-device preference, not account data.
export const useBiometricStore = create<BiometricStore>((set) => ({
  enabled: false,
  hydrated: false,
  hydrate: async () => {
    if (Platform.OS === "web") {
      set({ enabled: false, hydrated: true });
      return;
    }
    try {
      const value = await SecureStore.getItemAsync(STORAGE_KEY);
      set({ enabled: value === "true", hydrated: true });
    } catch {
      set({ enabled: false, hydrated: true });
    }
  },
  setEnabled: async (value) => {
    await SecureStore.setItemAsync(STORAGE_KEY, value ? "true" : "false");
    set({ enabled: value });
  },
}));

/** Returns null when the device can do biometrics/passcode, or a reason it can't. */
export async function biometricUnavailableReason(): Promise<string | null> {
  if (Platform.OS === "web")
    return "Biometric lock is available in the mobile app (Face ID / fingerprint).";
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) return "This device doesn't support biometric authentication.";
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (!enrolled)
    return "Set up Face ID, Touch ID or a fingerprint in your device settings first.";
  return null;
}

export async function authenticate(promptMessage: string): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    fallbackLabel: "Use passcode",
    cancelLabel: "Cancel",
  });
  return result.success;
}
