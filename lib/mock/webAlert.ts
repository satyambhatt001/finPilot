// React Native's Alert does nothing in a browser. On web, route it to the
// browser's alert/confirm dialogs so confirmations (sign out, delete…) work.
import { Alert, Platform } from "react-native";

type Btn = { text?: string; onPress?: (...args: any[]) => any; style?: string };

if (Platform.OS === "web" && typeof window !== "undefined") {
  (Alert as any).alert = (title: string, message?: string, buttons?: Btn[]) => {
    const text = [title, message].filter(Boolean).join("\n\n");
    if (!buttons || buttons.length === 0) {
      window.alert(text);
      return;
    }
    if (buttons.length === 1) {
      window.alert(text);
      buttons[0].onPress?.();
      return;
    }
    const cancel = buttons.find((b) => b.style === "cancel");
    const action = [...buttons].reverse().find((b) => b.style !== "cancel") ?? buttons[buttons.length - 1];
    if (window.confirm(text)) action.onPress?.();
    else cancel?.onPress?.();
  };
}
