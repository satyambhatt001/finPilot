import { GradientIconButton } from "@/components/GradientIconButton";
import { AI_GRADIENT, COLORS } from "@/constants/theme";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

export function ReceiptScannerModal({
  visible,
  onClose,
  onCaptured,
}: {
  visible: boolean;
  onClose: () => void;
  onCaptured: (base64: string, mimeType: string) => void;
}) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    if (visible && !permission?.granted) requestPermission();
  }, [visible, permission?.granted, requestPermission]);

  const handleCapture = async () => {
    if (capturing) return;
    // Demo build on web: with no camera available, the button still runs the
    // (simulated) scan so the flow can be shown.
    if (Platform.OS === "web" && (!cameraRef.current || !permission?.granted)) {
      onCaptured("", "image/jpeg");
      return;
    }
    if (!cameraRef.current) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.6,
      });
      if (photo?.base64) onCaptured(photo.base64, "image/jpeg");
    } catch (err) {
      console.error("Camera capture failed:", err);
    } finally {
      setCapturing(false);
    }
  };

  const handlePickFromLibrary = async () => {
    const libraryPermission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!libraryPermission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      base64: true,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    onCaptured(asset.base64 ?? "", asset.mimeType ?? "image/jpeg");
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* A Modal is its own native screen, so it needs its own provider to
          get the real notch / home-indicator insets on iOS. */}
      <SafeAreaProvider>
        <ScannerContent
          permission={permission}
          cameraRef={cameraRef}
          capturing={capturing}
          onClose={onClose}
          onCapture={handleCapture}
          onPickFromLibrary={handlePickFromLibrary}
        />
      </SafeAreaProvider>
    </Modal>
  );
}

function ScannerContent({
  permission,
  cameraRef,
  capturing,
  onClose,
  onCapture,
  onPickFromLibrary,
}: {
  permission: ReturnType<typeof useCameraPermissions>[0];
  cameraRef: React.RefObject<CameraView | null>;
  capturing: boolean;
  onClose: () => void;
  onCapture: () => void;
  onPickFromLibrary: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-black">
      {permission?.granted && (
        <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" />
      )}

      {/* Scan-frame overlay */}
      <View
        pointerEvents="none"
        className="absolute inset-0 items-center justify-center px-10"
      >
        <View
          className="w-full aspect-[3/4] rounded-2xl border-2 border-white/70"
          style={{ borderStyle: "dashed" }}
        />
      </View>

      <View
        pointerEvents="box-none"
        style={[
          StyleSheet.absoluteFill,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <View
          pointerEvents="box-none"
          className="flex-row items-center justify-between px-5 pt-3"
        >
          <TouchableOpacity
            onPress={onClose}
            hitSlop={12}
            accessibilityLabel="Close scanner"
            className="w-10 h-10 rounded-full bg-black/40 items-center justify-center"
          >
            <Feather name="x" size={18} color="#fff" />
          </TouchableOpacity>
          <View className="flex-row items-center gap-1.5 bg-black/40 rounded-full px-3 py-1.5">
            <MaterialCommunityIcons
              name="robot-outline"
              size={12}
              color={COLORS.teal}
            />
            <Text className="text-white text-[11px] font-medium">
              Align the receipt
            </Text>
          </View>
          <View className="w-10 h-10" />
        </View>

        <View className="flex-1" pointerEvents="none" />

        <View
          pointerEvents="box-none"
          className="flex-row items-center justify-between px-10 pb-6"
        >
          <TouchableOpacity
            onPress={onPickFromLibrary}
            disabled={capturing}
            className="w-12 h-12 rounded-full bg-black/40 items-center justify-center"
          >
            <Feather name="image" size={18} color="#fff" />
          </TouchableOpacity>

          <GradientIconButton
            icon="camera"
            colors={[AI_GRADIENT[1], AI_GRADIENT[0]]}
            size={72}
            iconSize={26}
            loading={capturing}
            disabled={Platform.OS !== "web" && !permission?.granted}
            borderColor="rgba(255,255,255,0.85)"
            onPress={onCapture}
          />

          <View className="w-12 h-12" />
        </View>
      </View>

      {Platform.OS !== "web" && !permission?.granted && permission?.canAskAgain === false && (
        <View className="absolute inset-0 items-center justify-center bg-black/80 px-10">
          <Feather name="camera-off" size={32} color="#8A8D96" />
          <Text className="text-white/70 text-sm mt-3 text-center">
            Camera access is off. Enable it in Settings to scan receipts.
          </Text>
          <TouchableOpacity onPress={onClose} className="mt-6">
            <Text className="text-white text-sm font-medium">Close</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
