import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useState } from "react";
import {
  Alert,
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

const C = {
  bg: "#F5F7F0",
  green: "#183D30",
  green2: "#315B46",
  lime: "#C5E86C",
  white: "#FFFFFF",
  muted: "#758176",
  border: "#E5EBDD",
  pale: "#E8EEDD",
};

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Brakuje danych", "Podaj e-mail i hasło.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          "Błąd logowania",
          data.message || "Nie udało się zalogować.",
        );
        return;
      }

      await SecureStore.setItemAsync("token", data.token);

      const onboardingCompleted = await SecureStore.getItemAsync(
        "onboardingCompleted",
      );

      if (onboardingCompleted === "true") {
        router.replace("/(tabs)");
      } else {
        router.replace("/onboarding");
      }
    } catch (error) {
      console.error("Login error:", error);

      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <Pressable
                onPress={() => router.back()}
                style={styles.backButton}
              >
                <Ionicons name="arrow-back" size={21} color={C.green} />
              </Pressable>

              <View style={styles.brand}>
                <View style={styles.logo}>
                  <Ionicons name="leaf" size={19} color={C.green} />
                </View>

                <Text style={styles.logoText}>zarobse</Text>
              </View>
            </View>

            <View style={styles.hero}>
              <View style={styles.heroBadge}>
                <View style={styles.badgeDot} />

                <Text style={styles.heroBadgeText}>WITAJ PONOWNIE</Text>
              </View>

              <Text style={styles.title}>Dobrze</Text>

              <View style={styles.titleRow}>
                <Text style={styles.title}>Cię</Text>

                <View style={styles.highlight}>
                  <Text style={styles.highlightText}>widzieć.</Text>
                </View>
              </View>

              <Text style={styles.description}>
                Zaloguj się i wróć do swoich zleceń oraz lokalnej społeczności.
              </Text>

              <View style={styles.miniIllustration}>
                <View style={styles.miniCircle}>
                  <Ionicons name="person" size={23} color={C.green} />
                </View>

                <View style={styles.miniLine} />

                <View style={styles.miniCircleSmall}>
                  <Ionicons name="checkmark" size={16} color={C.green} />
                </View>

                <Text style={styles.miniText}>Twoja okolica czeka</Text>
              </View>
            </View>

            <View style={styles.formCard}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>Zaloguj się</Text>

                <View style={styles.loginBadge}>
                  <Ionicons name="lock-closed" size={11} color={C.green2} />

                  <Text style={styles.loginBadgeText}>BEZPIECZNIE</Text>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Adres e-mail</Text>

                <View style={styles.inputContainer}>
                  <Ionicons
                    name="mail-outline"
                    size={19}
                    color={C.green2}
                    style={styles.inputIcon}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="jan@email.com"
                    placeholderTextColor="#A1AAA0"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Hasło</Text>

                <View style={styles.inputContainer}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={19}
                    color={C.green2}
                    style={styles.inputIcon}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Wpisz swoje hasło"
                    placeholderTextColor="#A1AAA0"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="go"
                    onSubmitEditing={handleLogin}
                  />

                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.passwordToggle}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color={C.muted}
                    />
                  </Pressable>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.loginButton,
                  loading && styles.buttonDisabled,
                  pressed && !loading && styles.buttonPressed,
                ]}
                onPress={handleLogin}
                disabled={loading}
              >
                <Text style={styles.loginButtonText}>
                  {loading ? "Logowanie..." : "Zaloguj się"}
                </Text>

                {!loading && (
                  <View style={styles.loginButtonIcon}>
                    <Ionicons name="arrow-forward" size={20} color={C.green} />
                  </View>
                )}
              </Pressable>

              <View style={styles.registerRow}>
                <Text style={styles.registerText}>Nie masz jeszcze konta?</Text>

                <Pressable onPress={() => router.replace("/register")}>
                  <Text style={styles.registerLink}>Zarejestruj się</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.footer}>
              <Ionicons
                name="shield-checkmark-outline"
                size={14}
                color={C.muted}
              />

              <Text style={styles.footerText}>Twoje dane są bezpieczne</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingVertical: 12,
    alignItems: "center",
  },

  content: {
    width: "100%",
    maxWidth: 420,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
  },

  logo: {
    width: 33,
    height: 33,
    borderRadius: 11,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  logoText: {
    color: C.green,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.8,
    marginLeft: 7,
  },

  hero: {
    marginBottom: 25,
  },

  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.green,
    marginRight: 7,
  },

  heroBadgeText: {
    color: C.green2,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },

  title: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "900",
    color: C.green,
    letterSpacing: -1.5,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  highlight: {
    backgroundColor: C.lime,
    borderRadius: 11,
    paddingHorizontal: 8,
    marginLeft: 8,
    transform: [{ rotate: "-2deg" }],
  },

  highlightText: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "900",
    color: C.green,
    letterSpacing: -1.5,
  },

  description: {
    fontSize: 14,
    lineHeight: 21,
    color: C.muted,
    marginTop: 11,
    maxWidth: 320,
  },

  miniIllustration: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
  },

  miniCircle: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  miniLine: {
    width: 24,
    height: 2,
    backgroundColor: "#B8C9A8",
  },

  miniCircleSmall: {
    width: 27,
    height: 27,
    borderRadius: 10,
    backgroundColor: C.pale,
    alignItems: "center",
    justifyContent: "center",
  },

  miniText: {
    fontSize: 10,
    color: C.green2,
    fontWeight: "700",
    marginLeft: 9,
  },

  formCard: {
    backgroundColor: C.white,
    borderRadius: 24,
    padding: 19,
    borderWidth: 1,
    borderColor: C.border,
  },

  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  formTitle: {
    color: C.green,
    fontSize: 18,
    fontWeight: "900",
  },

  loginBadge: {
    backgroundColor: C.pale,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  loginBadgeText: {
    color: C.green2,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.7,
  },

  field: {
    marginBottom: 16,
  },

  fieldLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: C.green,
    marginBottom: 8,
  },

  inputContainer: {
    height: 51,
    borderRadius: 14,
    backgroundColor: "#F8FAF5",
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },

  inputIcon: {
    marginRight: 9,
  },

  input: {
    flex: 1,
    color: C.green,
    fontSize: 14,
    paddingVertical: 0,
  },

  passwordToggle: {
    padding: 5,
    marginLeft: 4,
  },

  loginButton: {
    height: 55,
    backgroundColor: C.green,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginTop: 5,
  },

  loginButtonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "900",
  },

  loginButtonIcon: {
    position: "absolute",
    right: 10,
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },

  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 19,
    gap: 5,
  },

  registerText: {
    fontSize: 12,
    color: C.muted,
  },

  registerLink: {
    fontSize: 12,
    color: C.green,
    fontWeight: "900",
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 17,
    gap: 6,
  },

  footerText: {
    color: C.muted,
    fontSize: 10,
    fontWeight: "600",
  },
});
