import { Ionicons } from "@expo/vector-icons";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { fetch as expoFetch } from "expo/fetch";
import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  AlertButton,
  Image,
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

type UserProfile = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  bio: string;
  avatar: string;
  skills: string[];
};

export default function ProfileSettingsScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");

  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");

  const [avatar, setAvatar] = useState("");
  const [avatarChanged, setAvatarChanged] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // POBIERANIE PROFILU

  const fetchProfile = async () => {
    try {
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          "Błąd",
          data.message || "Nie udało się pobrać danych profilu.",
        );
        return;
      }

      const profile = data as UserProfile;

      setFirstName(profile.firstName || "");
      setLastName(profile.lastName || "");
      setEmail(profile.email || "");
      setPhone(profile.phone || "");
      setCity(profile.city || "");
      setBio(profile.bio || "");
      setAvatar(profile.avatar || "");
      setSkills(profile.skills || []);
      setAvatarChanged(false);
    } catch (error) {
      console.error("Profile settings fetch error:", error);
      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  // WYBÓR ZDJĘCIA Z GALERII

  const chooseFromGallery = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Brak uprawnień",
          "Aplikacja potrzebuje dostępu do galerii.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled) {
        setAvatar(result.assets[0].uri);
        setAvatarChanged(true);
      }
    } catch (error) {
      console.error("Gallery error:", error);
      Alert.alert("Błąd", "Nie udało się wybrać zdjęcia.");
    }
  };

  // ZROBIENIE ZDJĘCIA

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Brak uprawnień",
          "Aplikacja potrzebuje dostępu do aparatu.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled) {
        setAvatar(result.assets[0].uri);
        setAvatarChanged(true);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Błąd", "Nie udało się zrobić zdjęcia.");
    }
  };

  // USUWANIE ZDJĘCIA

  const removeAvatar = () => {
    setAvatar("");
    setAvatarChanged(true);
  };

  // OPCJE ZDJĘCIA

  const handleChangePhoto = () => {
    const options: AlertButton[] = [
      {
        text: "Aparat",
        onPress: takePhoto,
      },
      {
        text: "Galeria",
        onPress: chooseFromGallery,
      },
    ];

    if (avatar) {
      options.push({
        text: "Usuń zdjęcie",
        style: "destructive",
        onPress: removeAvatar,
      });
    }

    options.push({
      text: "Anuluj",
      style: "cancel",
    });

    Alert.alert("Zdjęcie profilowe", "Wybierz opcję.", options);
  };

  // UPLOAD ZDJĘCIA DO CLOUDINARY

  const uploadAvatar = async (imageUri: string): Promise<string> => {
    const file = new File(imageUri);
    const formData = new FormData();

    formData.append("file", file as any);
    formData.append("upload_preset", "zarobse_avatars");

    const response = await expoFetch(
      "https://api.cloudinary.com/v1_1/jjtzvske/image/upload",
      {
        method: "POST",
        body: formData,
      },
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Cloudinary upload error:", data);
      throw new Error(data.error?.message || "Nie udało się wysłać zdjęcia.");
    }

    if (!data.secure_url) {
      throw new Error("Cloudinary nie zwrócił adresu zdjęcia.");
    }

    return data.secure_url;
  };

  // DODAWANIE UMIEJĘTNOŚCI

  const addSkill = () => {
    const skill = newSkill.trim();

    if (!skill) {
      return;
    }

    if (skill.length > 30) {
      Alert.alert("Błąd", "Umiejętność może mieć maksymalnie 30 znaków.");
      return;
    }

    if (skills.length >= 10) {
      Alert.alert("Błąd", "Możesz dodać maksymalnie 10 umiejętności.");
      return;
    }

    const alreadyExists = skills.some(
      (existingSkill) => existingSkill.toLowerCase() === skill.toLowerCase(),
    );

    if (alreadyExists) {
      Alert.alert("Błąd", "Ta umiejętność jest już dodana.");
      return;
    }

    setSkills((currentSkills) => [...currentSkills, skill]);
    setNewSkill("");
  };

  // USUWANIE UMIEJĘTNOŚCI

  const removeSkill = (skillToRemove: string) => {
    setSkills((currentSkills) =>
      currentSkills.filter((skill) => skill !== skillToRemove),
    );
  };

  // ZAPIS PROFILU

  const handleSave = async () => {
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedPhone = phone.trim();
    const trimmedCity = city.trim();
    const trimmedBio = bio.trim();

    if (!trimmedFirstName || !trimmedLastName || !trimmedPhone) {
      Alert.alert("Błąd", "Imię, nazwisko i numer telefonu są wymagane.");
      return;
    }

    const normalizedPhone = trimmedPhone.replace(/[\s()-]/g, "");
    const phoneRegex = /^\+?[0-9]{9,15}$/;

    if (!phoneRegex.test(normalizedPhone)) {
      Alert.alert(
        "Błędny numer telefonu",
        "Podaj poprawny numer telefonu, np. +48 500 600 700.",
      );
      return;
    }

    if (trimmedFirstName.length > 50) {
      Alert.alert("Błąd", "Imię może mieć maksymalnie 50 znaków.");
      return;
    }

    if (trimmedLastName.length > 50) {
      Alert.alert("Błąd", "Nazwisko może mieć maksymalnie 50 znaków.");
      return;
    }

    if (trimmedCity.length > 80) {
      Alert.alert("Błąd", "Miejscowość może mieć maksymalnie 80 znaków.");
      return;
    }

    if (trimmedBio.length > 300) {
      Alert.alert("Błąd", "Opis profilu może mieć maksymalnie 300 znaków.");
      return;
    }

    try {
      setSaving(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      let avatarUrl = avatar;

      if (avatarChanged && avatar) {
        avatarUrl = await uploadAvatar(avatar);
      }

      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: trimmedFirstName,
          lastName: trimmedLastName,
          phone: trimmedPhone,
          city: trimmedCity,
          bio: trimmedBio,
          skills,
          avatar: avatarUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się zapisać zmian.");
        return;
      }

      setAvatar(avatarUrl);
      setAvatarChanged(false);

      Alert.alert("Gotowe", "Profil został zaktualizowany.", [
        {
          text: "OK",
          onPress: () => router.replace("/(tabs)/profile"),
        },
      ]);
    } catch (error) {
      console.error("Profile update error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Nie udało się zapisać profilu lub wysłać zdjęcia.";

      Alert.alert("Błąd", message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // EKRAN ŁADOWANIA

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#789B38" />
        </View>
      </SafeAreaView>
    );
  }

  // WIDOK USTAWIEŃ

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          {/* NAGŁÓWEK */}

          <View style={styles.header}>
            <Pressable
              style={styles.backButton}
              onPress={() => router.back()}
              disabled={saving}
            >
              <Ionicons name="arrow-back" size={21} color="#183D30" />
            </Pressable>

            <Text style={styles.headerEyebrow}>TWOJE KONTO</Text>
            <Text style={styles.headerTitle}>Ustawienia profilu</Text>
            <Text style={styles.headerSubtitle}>
              Zadbaj o swoje dane i pokaż innym, co potrafisz.
            </Text>
          </View>

          {/* ZDJĘCIE PROFILOWE */}

          <View style={styles.avatarCard}>
            <View style={styles.avatarWrapper}>
              <Image
                source={
                  avatar
                    ? { uri: avatar }
                    : require("../assets/images/undraw_friendly-guy-avatar_dqp5 (1).png")
                }
                style={styles.avatar}
              />

              <View style={styles.avatarCameraBadge}>
                <Ionicons name="camera" size={16} color="#183D30" />
              </View>
            </View>

            <Text style={styles.avatarName}>
              {firstName || "Twoje imię"} {lastName}
            </Text>

            <Text style={styles.avatarDescription}>
              Twoje zdjęcie pomaga innym Cię rozpoznać.
            </Text>

            <Pressable
              style={styles.changePhotoButton}
              onPress={handleChangePhoto}
              disabled={saving}
            >
              <Ionicons name="camera-outline" size={17} color="#183D30" />
              <Text style={styles.changePhoto}>Zmień zdjęcie</Text>
            </Pressable>
          </View>

          {/* DANE UŻYTKOWNIKA */}

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Ionicons name="person-outline" size={19} color="#183D30" />
              </View>

              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>Dane użytkownika</Text>
                <Text style={styles.sectionSubtitle}>
                  Podstawowe informacje o Tobie
                </Text>
              </View>
            </View>

            <View style={styles.profileFormCard}>
              <View style={styles.inputCard}>
                <Text style={styles.label}>Imię</Text>
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  style={styles.input}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={50}
                  placeholder="Twoje imię"
                  placeholderTextColor="#A0AA9B"
                />
              </View>

              <View style={styles.inputCard}>
                <Text style={styles.label}>Nazwisko</Text>
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  style={styles.input}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={50}
                  placeholder="Twoje nazwisko"
                  placeholderTextColor="#A0AA9B"
                />
              </View>

              <View style={styles.inputCard}>
                <Text style={styles.label}>Adres e-mail</Text>

                <View style={styles.readOnlyRow}>
                  <TextInput
                    value={email}
                    editable={false}
                    style={[styles.input, styles.disabledInput]}
                  />

                  <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color="#A0AA9B"
                  />
                </View>

                <Text style={styles.fieldHint}>
                  Adres e-mail nie może być zmieniony w tym miejscu.
                </Text>
              </View>

              <View style={styles.inputCard}>
                <Text style={styles.label}>Numer telefonu</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  style={styles.input}
                  keyboardType="phone-pad"
                  maxLength={20}
                  placeholder="+48 500 600 700"
                  placeholderTextColor="#A0AA9B"
                />
              </View>

              <View style={styles.inputCard}>
                <Text style={styles.label}>Miejscowość</Text>

                <View style={styles.inputWithIcon}>
                  <Ionicons name="location-outline" size={18} color="#789078" />

                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    style={styles.input}
                    autoCapitalize="words"
                    maxLength={80}
                    placeholder="Np. Kraków"
                    placeholderTextColor="#A0AA9B"
                  />
                </View>
              </View>

              <View style={[styles.inputCard, styles.lastInputCard]}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Opis profilu</Text>
                  <Text style={styles.counterText}>{bio.length}/300</Text>
                </View>

                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Napisz kilka słów o sobie..."
                  placeholderTextColor="#A0AA9B"
                  multiline
                  maxLength={300}
                  style={styles.bioInput}
                />
              </View>
            </View>
          </View>

          {/* UMIEJĘTNOŚCI */}

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Ionicons name="flash-outline" size={19} color="#183D30" />
              </View>

              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>Twoje umiejętności</Text>
                <Text style={styles.sectionSubtitle}>
                  Pokaż, w czym możesz pomóc innym
                </Text>
              </View>
            </View>

            <View style={styles.formCard}>
              {skills.length > 0 ? (
                <View style={styles.skillsContainer}>
                  {skills.map((skill) => (
                    <View key={skill} style={styles.skillTag}>
                      <Text style={styles.skillTagText}>{skill}</Text>

                      <Pressable
                        onPress={() => removeSkill(skill)}
                        hitSlop={10}
                        disabled={saving}
                      >
                        <Ionicons
                          name="close-circle"
                          size={18}
                          color="#52752F"
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptySkills}>
                  <Ionicons name="pricetag-outline" size={23} color="#89958B" />
                  <Text style={styles.emptySkillsText}>
                    Nie dodano jeszcze żadnych umiejętności.
                  </Text>
                </View>
              )}

              <View style={styles.addSkillRow}>
                <TextInput
                  value={newSkill}
                  onChangeText={setNewSkill}
                  placeholder="Np. montaż mebli"
                  placeholderTextColor="#A0AA9B"
                  style={styles.skillInput}
                  maxLength={30}
                  returnKeyType="done"
                  onSubmitEditing={addSkill}
                  editable={skills.length < 10 && !saving}
                />

                <Pressable
                  style={[
                    styles.addSkillButton,
                    (skills.length >= 10 || saving) &&
                      styles.addSkillButtonDisabled,
                  ]}
                  onPress={addSkill}
                  disabled={skills.length >= 10 || saving}
                >
                  <Ionicons name="add" size={25} color="#183D30" />
                </Pressable>
              </View>

              <Text style={styles.helperText}>
                {skills.length}/10 umiejętności · maks. 30 znaków każda
              </Text>
            </View>
          </View>

          {/* BEZPIECZEŃSTWO */}

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={19}
                  color="#183D30"
                />
              </View>

              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>Bezpieczeństwo</Text>
                <Text style={styles.sectionSubtitle}>
                  Zadbaj o dostęp do swojego konta
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.securityCard}
              onPress={() => router.push("/change-password")}
              disabled={saving}
            >
              <View style={styles.securityIcon}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color="#183D30"
                />
              </View>

              <View style={styles.securityContent}>
                <Text style={styles.securityTitle}>Zmień hasło</Text>
                <Text style={styles.securitySubtitle}>
                  Zaktualizuj hasło do swojego konta
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#789078" />
            </Pressable>
          </View>

          {/* ZAPIS */}

          <Pressable
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <View style={styles.savingRow}>
                <ActivityIndicator size="small" color="#183D30" />
                <Text style={styles.saveButtonText}>Zapisywanie...</Text>
              </View>
            ) : (
              <View style={styles.savingRow}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#183D30"
                />
                <Text style={styles.saveButtonText}>Zapisz zmiany</Text>
              </View>
            )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 45,
  },

  // HEADER
  header: {
    marginBottom: 22,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 23,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
    color: "#789078",
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 29,
    fontWeight: "900",
    letterSpacing: -1,
    color: "#183D30",
  },
  headerSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#788579",
    marginTop: 8,
  },

  // AVATAR
  avatarCard: {
    backgroundColor: "#183D30",
    borderRadius: 24,
    padding: 23,
    alignItems: "center",
    marginBottom: 29,
  },
  avatarWrapper: {
    width: 116,
    height: 116,
    borderRadius: 58,
    padding: 4,
    backgroundColor: "rgba(197,232,108,0.3)",
    marginBottom: 14,
    position: "relative",
  },
  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: 54,
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  avatarCameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#183D30",
  },
  avatarName: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    marginTop: 2,
  },
  avatarDescription: {
    color: "#C0CEC0",
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  changePhotoButton: {
    marginTop: 17,
    backgroundColor: "#C5E86C",
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  changePhoto: {
    color: "#183D30",
    fontWeight: "900",
    fontSize: 13,
  },

  // SECTIONS
  section: {
    marginBottom: 27,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 11,
  },
  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHeadingText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#183D30",
  },
  sectionSubtitle: {
    fontSize: 11,
    color: "#89958B",
    marginTop: 3,
  },

  // PROFILE FORM - ODDZIELNE POLA
  profileFormCard: {
    backgroundColor: "transparent",
    padding: 0,
    borderWidth: 0,
  },
  inputCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5EADF",
    paddingHorizontal: 15,
    paddingVertical: 11,
    marginBottom: 10,
  },
  lastInputCard: {
    marginBottom: 0,
  },

  // FORM
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  label: {
    fontSize: 12,
    fontWeight: "800",
    color: "#526157",
    marginBottom: 8,
  },
  input: {
    minHeight: 44,
    fontSize: 15,
    color: "#183D30",
    fontWeight: "600",
    paddingVertical: 9,
  },
  disabledInput: {
    color: "#9CA99C",
  },
  readOnlyRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E9EFDF",
  },
  fieldHint: {
    fontSize: 10,
    color: "#9AA598",
    marginTop: 4,
  },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#E9EFDF",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bioInput: {
    minHeight: 100,
    textAlignVertical: "top",
    fontSize: 14,
    lineHeight: 21,
    color: "#183D30",
    backgroundColor: "#F8FAF5",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E5EADF",
    padding: 12,
  },
  counterText: {
    fontSize: 11,
    color: "#89958B",
    marginBottom: 8,
  },

  // SKILLS
  skillsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 15,
  },
  skillTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EDF4DF",
    paddingLeft: 13,
    paddingRight: 9,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 7,
  },
  skillTagText: {
    color: "#355B32",
    fontSize: 12,
    fontWeight: "800",
  },
  emptySkills: {
    alignItems: "center",
    paddingVertical: 17,
    gap: 8,
  },
  emptySkillsText: {
    fontSize: 12,
    color: "#89958B",
    textAlign: "center",
  },
  addSkillRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  skillInput: {
    flex: 1,
    minHeight: 48,
    backgroundColor: "#F8FAF5",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5EADF",
    paddingHorizontal: 13,
    fontSize: 13,
    color: "#183D30",
  },
  addSkillButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },
  addSkillButtonDisabled: {
    opacity: 0.45,
  },
  helperText: {
    marginTop: 10,
    fontSize: 11,
    color: "#89958B",
  },

  // SECURITY
  securityCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#E5EADF",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  securityIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  securityContent: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#183D30",
  },
  securitySubtitle: {
    fontSize: 11,
    color: "#89958B",
    marginTop: 4,
  },

  // SAVE
  saveButton: {
    backgroundColor: "#C5E86C",
    paddingVertical: 17,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
    marginBottom: 25,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#183D30",
    fontWeight: "900",
    fontSize: 15,
  },
  savingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
});
