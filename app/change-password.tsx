import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { API_URL } from "../constants/api";

export default function ChangePasswordScreen() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Błąd", "Uzupełnij wszystkie pola.");
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert("Błąd", "Nowe hasło musi mieć co najmniej 8 znaków.");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Błąd", "Nowe hasła nie są takie same.");
      return;
    }

    if (currentPassword === newPassword) {
      Alert.alert("Błąd", "Nowe hasło musi różnić się od aktualnego.");
      return;
    }

    try {
      setLoading(true);
      Keyboard.dismiss();

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        Alert.alert("Błąd", "Musisz być zalogowany.");
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/auth/change-password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {
          message: "Serwer zwrócił nieprawidłową odpowiedź.",
        };
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się zmienić hasła.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      Alert.alert("Hasło zmienione", "Twoje nowe hasło zostało zapisane.", [
        {
          text: "Gotowe",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Change password error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z serwerem.");
    } finally {
      setLoading(false);
    }
  };

  const renderPasswordInput = (
    label: string,
    placeholder: string,
    value: string,
    onChangeText: (value: string) => void,
    visible: boolean,
    setVisible: (value: boolean) => void,
    textContentType: "password" | "newPassword",
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.inputWrapper}>
        <Ionicons name="lock-closed-outline" size={19} color="#829080" />

        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          placeholder={placeholder}
          placeholderTextColor="#A0AA9F"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType={textContentType}
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
          editable={!loading}
        />

        <Pressable
          onPress={() => setVisible(!visible)}
          hitSlop={10}
          disabled={loading}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={21}
            color="#829080"
          />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
            <Pressable
              style={styles.backButton}
              onPress={() => router.back()}
              disabled={loading}
            >
              <Ionicons name="arrow-back" size={22} color="#183D30" />
            </Pressable>

            <Text style={styles.topBarTitle}>Bezpieczeństwo</Text>
            <View style={styles.topBarSpacer} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={30}
                color="#183D30"
              />
            </View>

            <Text style={styles.eyebrow}>USTAWIENIA KONTA</Text>
            <Text style={styles.title}>Zmień hasło</Text>
            <Text style={styles.subtitle}>
              Zadbaj o bezpieczeństwo swojego konta. Ustaw nowe, trudne do
              odgadnięcia hasło.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderIcon}>
                <Ionicons name="key-outline" size={19} color="#183D30" />
              </View>
              <View style={styles.cardHeaderText}>
                <Text style={styles.cardTitle}>Nowe dane logowania</Text>
                <Text style={styles.cardSubtitle}>
                  Wprowadź aktualne i nowe hasło.
                </Text>
              </View>
            </View>

            <View style={styles.separator} />

            {renderPasswordInput(
              "Aktualne hasło",
              "Wpisz aktualne hasło",
              currentPassword,
              setCurrentPassword,
              showCurrent,
              setShowCurrent,
              "password",
            )}

            {renderPasswordInput(
              "Nowe hasło",
              "Minimum 8 znaków",
              newPassword,
              setNewPassword,
              showNew,
              setShowNew,
              "newPassword",
            )}

            <View style={styles.passwordHint}>
              <Ionicons
                name="information-circle-outline"
                size={17}
                color="#718071"
              />
              <Text style={styles.passwordHintText}>
                Nowe hasło musi mieć co najmniej 8 znaków.
              </Text>
            </View>

            {renderPasswordInput(
              "Powtórz nowe hasło",
              "Wpisz ponownie nowe hasło",
              confirmPassword,
              setConfirmPassword,
              showConfirm,
              setShowConfirm,
              "newPassword",
            )}

            {confirmPassword.length > 0 && (
              <View style={styles.matchInfo}>
                <Ionicons
                  name={
                    newPassword === confirmPassword
                      ? "checkmark-circle"
                      : "alert-circle"
                  }
                  size={16}
                  color={
                    newPassword === confirmPassword ? "#55734A" : "#C16B50"
                  }
                />
                <Text
                  style={[
                    styles.matchText,
                    newPassword !== confirmPassword && styles.matchTextError,
                  ]}
                >
                  {newPassword === confirmPassword
                    ? "Hasła są zgodne"
                    : "Hasła nie są takie same"}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.securityInfo}>
            <View style={styles.securityIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={21}
                color="#55734A"
              />
            </View>
            <View style={styles.securityTextWrapper}>
              <Text style={styles.securityTitle}>
                Twoje konto jest chronione
              </Text>
              <Text style={styles.securityDescription}>
                Hasło jest bezpiecznie przetwarzane i przechowywane w postaci
                skrótu kryptograficznego.
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleChangePassword}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#183D30" />
            ) : (
              <Ionicons name="lock-closed-outline" size={20} color="#183D30" />
            )}

            <Text style={styles.saveButtonText}>
              {loading ? "Zapisywanie..." : "Zmień hasło"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Wróć do profilu</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#183D30",
  },
  topBarSpacer: {
    width: 42,
  },
  header: {
    marginBottom: 23,
  },
  headerIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#718071",
    marginBottom: 7,
  },
  title: {
    fontSize: 30,
    lineHeight: 37,
    fontWeight: "900",
    color: "#183D30",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#718071",
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#E8EDE3",
    padding: 18,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  cardHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#183D30",
  },
  cardSubtitle: {
    fontSize: 12,
    color: "#879486",
    marginTop: 3,
  },
  separator: {
    height: 1,
    backgroundColor: "#EEF1EA",
    marginVertical: 17,
  },
  field: {
    marginBottom: 17,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#526253",
    marginBottom: 9,
  },
  inputWrapper: {
    minHeight: 53,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E3EADF",
    backgroundColor: "#F8FAF5",
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#183D30",
    paddingVertical: 12,
  },
  passwordHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -7,
    marginBottom: 17,
  },
  passwordHintText: {
    fontSize: 11,
    color: "#879486",
  },
  matchInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -8,
    marginBottom: 5,
  },
  matchText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#55734A",
  },
  matchTextError: {
    color: "#C16B50",
  },
  securityInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: "#EDF3E5",
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
  },
  securityIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#DCE9C8",
    alignItems: "center",
    justifyContent: "center",
  },
  securityTextWrapper: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#183D30",
  },
  securityDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: "#718071",
    marginTop: 4,
  },
  saveButton: {
    minHeight: 57,
    borderRadius: 17,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
    marginTop: 22,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#183D30",
  },
  cancelButton: {
    alignItems: "center",
    paddingVertical: 17,
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#718071",
  },
});
