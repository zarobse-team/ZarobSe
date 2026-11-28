import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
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

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password
    ) {
      Alert.alert("Brakuje danych", "Uzupełnij wszystkie pola.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      Alert.alert("Niepoprawny e-mail", "Podaj poprawny adres email.");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Za krótkie hasło", "Hasło musi mieć co najmniej 8 znaków.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: normalizedEmail,
          phone: normalizedPhone,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          "Błąd rejestracji",
          data.message || "Nie udało się utworzyć konta.",
        );
        return;
      }

      Alert.alert(
        "Witaj w ZarobSe! 🎉",
        "Twoje konto zostało utworzone. Możesz się teraz zalogować.",
        [
          {
            text: "Zaloguj się",
            onPress: () => router.replace("/login"),
          },
        ],
      );
    } catch (error) {
      console.error("Register error:", error);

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

                <Text style={styles.heroBadgeText}>DOŁĄCZ DO SPOŁECZNOŚCI</Text>
              </View>

              <Text style={styles.title}>Stwórz swoje</Text>

              <Text style={styles.titleSecond}>konto.</Text>

              <Text style={styles.description}>
                Zacznij zarabiać, pomagając ludziom w swojej okolicy.
              </Text>

              <View style={styles.miniIllustration}>
                <View style={styles.miniCircle}>
                  <Ionicons name="person-add" size={23} color={C.green} />
                </View>

                <View style={styles.miniLine} />

                <View style={styles.miniCircleSmall}>
                  <Ionicons name="checkmark" size={16} color={C.green} />
                </View>

                <Text style={styles.miniText}>
                  Twoja przygoda zaczyna się tutaj
                </Text>
              </View>
            </View>

            <View style={styles.formCard}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>Twoje dane</Text>

                <View style={styles.requiredBadge}>
                  <Text style={styles.requiredText}>WYMAGANE</Text>
                </View>
              </View>

              <View style={styles.nameRow}>
                <View style={styles.nameField}>
                  <Text style={styles.fieldLabel}>Imię</Text>

                  <InputField
                    icon="person-outline"
                    placeholder="Jan"
                    value={firstName}
                    onChangeText={setFirstName}
                    autoCapitalize="words"
                    autoCorrect={false}
                  />
                </View>

                <View style={styles.nameField}>
                  <Text style={styles.fieldLabel}>Nazwisko</Text>

                  <InputField
                    icon="person-outline"
                    placeholder="Kowalski"
                    value={lastName}
                    onChangeText={setLastName}
                    autoCapitalize="words"
                    autoCorrect={false}
                  />
                </View>
              </View>

              <View style={[styles.field, { marginTop: 10 }]}>
                <Text style={styles.fieldLabel}>Adres e-mail</Text>

                <InputField
                  icon="mail-outline"
                  placeholder="jan@email.com"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Numer telefonu</Text>

                <InputField
                  icon="call-outline"
                  placeholder="+48 000 000 000"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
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
                    placeholder="Minimum 8 znaków"
                    placeholderTextColor="#A1AAA0"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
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

                <View style={styles.passwordHint}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={14}
                    color={C.green2}
                  />

                  <Text style={styles.passwordHintText}>Minimum 8 znaków</Text>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.registerButton,
                  loading && styles.buttonDisabled,
                  pressed && !loading && styles.buttonPressed,
                ]}
                onPress={handleRegister}
                disabled={loading}
              >
                <Text style={styles.registerButtonText}>
                  {loading ? "Tworzenie konta..." : "Utwórz konto"}
                </Text>

                {!loading && (
                  <View style={styles.registerButtonIcon}>
                    <Ionicons name="arrow-forward" size={20} color={C.green} />
                  </View>
                )}
              </Pressable>

              <View style={styles.loginRow}>
                <Text style={styles.loginText}>Masz już konto?</Text>

                <Pressable onPress={() => router.replace("/login")}>
                  <Text style={styles.loginLink}>Zaloguj się</Text>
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

function InputField({
  icon,
  placeholder,
  value,
  onChangeText,
  autoCapitalize,
  autoCorrect,
  keyboardType,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;
  keyboardType?: "default" | "email-address" | "phone-pad";
}) {
  return (
    <View style={styles.inputContainer}>
      <Ionicons
        name={icon}
        size={19}
        color={C.green2}
        style={styles.inputIcon}
      />

      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor="#A1AAA0"
        value={value}
        onChangeText={onChangeText}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        keyboardType={keyboardType}
      />
    </View>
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

  // HEADER

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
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

  // HERO

  hero: {
    marginBottom: 22,
  },

  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 11,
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
    fontSize: 34,
    lineHeight: 39,
    fontWeight: "900",
    color: C.green,
    letterSpacing: -1.4,
  },

  titleSecond: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "900",
    color: C.green,
    letterSpacing: -1.4,
  },

  description: {
    fontSize: 14,
    lineHeight: 21,
    color: C.muted,
    marginTop: 9,
    maxWidth: 310,
  },

  // MINI DECORATION

  miniIllustration: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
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

  // FORM CARD

  formCard: {
    backgroundColor: C.white,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
  },

  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 17,
  },

  formTitle: {
    color: C.green,
    fontSize: 17,
    fontWeight: "900",
  },

  requiredBadge: {
    backgroundColor: C.pale,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  requiredText: {
    color: C.green2,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  // FIELDS

  nameRow: {
    flexDirection: "row",
    gap: 10,
  },

  nameField: {
    flex: 1,
  },

  field: {
    marginBottom: 13,
  },

  fieldLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: C.green,
    marginBottom: 7,
  },

  inputContainer: {
    height: 49,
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

  passwordHint: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
  },

  passwordHintText: {
    color: C.muted,
    fontSize: 10,
    marginLeft: 5,
  },

  // BUTTON

  registerButton: {
    height: 55,
    backgroundColor: C.green,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginTop: 8,
  },

  registerButtonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "900",
  },

  registerButtonIcon: {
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

  // LOGIN

  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 17,
    gap: 5,
  },

  loginText: {
    fontSize: 12,
    color: C.muted,
  },

  loginLink: {
    fontSize: 12,
    color: C.green,
    fontWeight: "900",
  },

  // FOOTER

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
    gap: 6,
  },

  footerText: {
    color: C.muted,
    fontSize: 10,
    fontWeight: "600",
  },
});
