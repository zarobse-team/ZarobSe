import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { API_URL } from "../../constants/api";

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

export default function ProfileScreen() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [averageRating, setAverageRating] = useState(0);
  const [reviewsCount, setReviewsCount] = useState(0);

  const fetchProfile = async () => {
    try {
      setLoading(true);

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
        Alert.alert("Błąd", data.message || "Nie udało się pobrać profilu.");
        return;
      }

      setUser(data);

      // Pobieranie średniej oceny i liczby opinii.
      try {
        const reviewsResponse = await fetch(
          `${API_URL}/api/users/${data._id}/reviews`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (reviewsResponse.ok) {
          const reviewsData = await reviewsResponse.json();

          setAverageRating(Number(reviewsData.averageRating) || 0);
          setReviewsCount(Number(reviewsData.reviewsCount) || 0);
        } else {
          setAverageRating(0);
          setReviewsCount(0);
        }
      } catch (reviewsError) {
        console.error("Profile reviews error:", reviewsError);
        setAverageRating(0);
        setReviewsCount(0);
      }
    } catch (error) {
      console.error("Profile error:", error);
      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await SecureStore.deleteItemAsync("token");
      router.replace("/welcome");
    } catch {
      Alert.alert("Błąd", "Nie udało się wylogować.");
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, []),
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#52752F" />
          <Text style={styles.loadingText}>Ładowanie profilu...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <View style={styles.errorIcon}>
            <Ionicons name="person-outline" size={32} color="#52752F" />
          </View>

          <Text style={styles.errorTitle}>Nie udało się pobrać profilu</Text>

          <Pressable onPress={fetchProfile} style={styles.retryButton}>
            <Ionicons name="refresh-outline" size={17} color="#183D30" />
            <Text style={styles.retryButtonText}>Spróbuj ponownie</Text>
          </Pressable>

          <Pressable onPress={handleLogout} style={styles.errorLogout}>
            <Text style={styles.errorLogoutText}>Wyloguj się</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const fullName =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Użytkownik";

  const initials =
    `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase();

  const reviewWord =
    reviewsCount === 1
      ? "opinia"
      : [2, 3, 4].includes(reviewsCount % 10) &&
          ![12, 13, 14].includes(reviewsCount % 100)
        ? "opinie"
        : "opinii";

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* NAGŁÓWEK */}

        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>TWOJE KONTO</Text>
            <Text style={styles.headerTitle}>Mój profil</Text>
          </View>

          <Pressable
            style={styles.headerEditButton}
            onPress={() => router.push("/profilesettings")}
          >
            <Ionicons name="create-outline" size={19} color="#183D30" />
          </Pressable>
        </View>

        {/* KARTA PROFILU */}

        <View style={styles.profileCard}>
          <View style={styles.profileCardDecoration} />

          <View style={styles.profileTopRow}>
            <View style={styles.avatarOuter}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitials}>{initials || "U"}</Text>
                </View>
              )}

              <View style={styles.avatarStatus}>
                <Ionicons name="checkmark" size={12} color="#183D30" />
              </View>
            </View>

            <View style={styles.profileIdentity}>
              <Text style={styles.profileName}>{fullName}</Text>

              <View style={styles.profileLocation}>
                <Ionicons name="location-outline" size={14} color="#C5E86C" />
                <Text style={styles.profileLocationText}>
                  {user.city || "Nie podano miejscowości"}
                </Text>
              </View>

              {/* OCENA UŻYTKOWNIKA */}

              <View style={styles.profileRatingRow}>
                <Ionicons name="star" size={16} color="#F5C451" />

                {reviewsCount > 0 ? (
                  <>
                    <Text style={styles.profileRatingText}>
                      {averageRating.toFixed(1).replace(".", ",")}/5
                    </Text>

                    <Text style={styles.profileReviewsText}>
                      · {reviewsCount} {reviewWord}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.profileReviewsText}>Brak ocen</Text>
                )}
              </View>
            </View>
          </View>

          <View style={styles.profileCardDivider} />

          <View style={styles.profileCardFooter}>
            <View style={styles.profileMemberInfo}>
              <Ionicons
                name="person-circle-outline"
                size={17}
                color="#C5E86C"
              />
              <Text style={styles.profileMemberText}>Profil ZarobSe</Text>
            </View>

            <Pressable
              style={styles.profileEditButton}
              onPress={() => router.push("/profilesettings")}
            >
              <Text style={styles.profileEditButtonText}>Edytuj profil</Text>
              <Ionicons name="arrow-forward" size={14} color="#183D30" />
            </Pressable>
          </View>
        </View>

        {/* O MNIE */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>O mnie</Text>
              <Text style={styles.sectionSubtitle}>Kilka słów o Tobie</Text>
            </View>

            <View style={styles.sectionIcon}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={19}
                color="#52752F"
              />
            </View>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.bioText}>
              {user.bio?.trim() ||
                "Nie dodano jeszcze opisu. Napisz kilka słów o sobie, aby inni użytkownicy mogli Cię lepiej poznać."}
            </Text>
          </View>
        </View>

        {/* DANE KONTAKTOWE */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Dane kontaktowe</Text>
              <Text style={styles.sectionSubtitle}>
                Twoje dane i informacje
              </Text>
            </View>

            <View style={styles.sectionIcon}>
              <Ionicons name="call-outline" size={19} color="#52752F" />
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.contactRow}>
              <View style={styles.contactIcon}>
                <Ionicons name="mail-outline" size={19} color="#52752F" />
              </View>

              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Adres e-mail</Text>
                <Text style={styles.contactValue}>
                  {user.email || "Nie podano"}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.contactRow}>
              <View style={styles.contactIcon}>
                <Ionicons name="call-outline" size={19} color="#52752F" />
              </View>

              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Numer telefonu</Text>
                <Text style={styles.contactValue}>
                  {user.phone || "Nie podano"}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.contactRow}>
              <View style={styles.contactIcon}>
                <Ionicons name="location-outline" size={19} color="#52752F" />
              </View>

              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Miejscowość</Text>
                <Text style={styles.contactValue}>
                  {user.city || "Nie podano"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* UMIEJĘTNOŚCI */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Umiejętności</Text>
              <Text style={styles.sectionSubtitle}>
                W czym możesz pomóc innym?
              </Text>
            </View>

            <View style={styles.sectionIcon}>
              <Ionicons name="construct-outline" size={19} color="#52752F" />
            </View>
          </View>

          <View style={styles.infoCard}>
            {user.skills && user.skills.length > 0 ? (
              <View style={styles.tagsContainer}>
                {user.skills.map((skill, index) => (
                  <View key={`${skill}-${index}`} style={styles.tag}>
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color="#52752F"
                    />
                    <Text style={styles.tagText}>{skill}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.noSkills}>
                <Ionicons name="leaf-outline" size={25} color="#789B58" />
                <Text style={styles.noSkillsText}>
                  Nie dodano jeszcze żadnych umiejętności.
                </Text>
                <Text style={styles.noSkillsHint}>
                  Dodaj je podczas edycji profilu.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* EDYCJA PROFILU */}

        <Pressable
          style={styles.settingsButton}
          onPress={() => router.push("/profilesettings")}
        >
          <View style={styles.settingsButtonIcon}>
            <Ionicons name="settings-outline" size={20} color="#183D30" />
          </View>

          <View style={styles.settingsButtonContent}>
            <Text style={styles.settingsButtonTitle}>Ustawienia profilu</Text>
            <Text style={styles.settingsButtonSubtitle}>
              Zmień swoje dane i informacje
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={19} color="#829083" />
        </Pressable>

        {/* WYLOGOWANIE */}

        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={19} color="#B65C4C" />
          <Text style={styles.logoutButtonText}>Wyloguj się</Text>
        </Pressable>

        <Text style={styles.footerText}>ZarobSe</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 17,
    paddingBottom: 35,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  loadingText: {
    marginTop: 13,
    fontSize: 13,
    color: "#718071",
    fontWeight: "600",
  },

  errorIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  errorTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#183D30",
    textAlign: "center",
  },

  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#C5E86C",
    paddingHorizontal: 19,
    paddingVertical: 13,
    borderRadius: 13,
    marginTop: 20,
  },

  retryButtonText: {
    color: "#183D30",
    fontSize: 13,
    fontWeight: "900",
  },

  errorLogout: {
    padding: 12,
    marginTop: 5,
  },

  errorLogoutText: {
    color: "#B65C4C",
    fontWeight: "700",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
    color: "#789B38",
    marginBottom: 5,
  },

  headerTitle: {
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.8,
    color: "#183D30",
  },

  headerEditButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
    alignItems: "center",
    justifyContent: "center",
  },

  profileCard: {
    backgroundColor: "#183D30",
    borderRadius: 23,
    padding: 19,
    overflow: "hidden",
    marginBottom: 27,
  },

  profileCardDecoration: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(197,232,108,0.07)",
    top: -95,
    right: -50,
  },

  profileTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },

  avatarOuter: {
    width: 88,
    height: 88,
    borderRadius: 28,
    padding: 3,
    backgroundColor: "#C5E86C",
    position: "relative",
  },

  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: 25,
  },

  avatarPlaceholder: {
    flex: 1,
    borderRadius: 25,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarInitials: {
    fontSize: 27,
    fontWeight: "900",
    color: "#183D30",
  },

  avatarStatus: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 24,
    height: 24,
    borderRadius: 9,
    backgroundColor: "#C5E86C",
    borderWidth: 2,
    borderColor: "#183D30",
    alignItems: "center",
    justifyContent: "center",
  },

  profileIdentity: {
    flex: 1,
  },

  profileName: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  profileLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },

  profileLocationText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#D0DDCB",
    flexShrink: 1,
  },

  profileRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 9,
  },

  profileRatingText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  profileReviewsText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#D0DDCB",
  },

  profileCardDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.15)",
    marginVertical: 17,
  },

  profileCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  profileMemberInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  profileMemberText: {
    color: "#D0DDCB",
    fontSize: 11,
    fontWeight: "700",
  },

  profileEditButton: {
    backgroundColor: "#C5E86C",
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  profileEditButtonText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#183D30",
  },

  section: {
    marginBottom: 25,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#183D30",
  },

  sectionSubtitle: {
    fontSize: 11,
    color: "#89958B",
    marginTop: 4,
  },

  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5EADF",
    padding: 16,
  },

  bioText: {
    fontSize: 13,
    lineHeight: 21,
    color: "#526157",
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
  },

  contactIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: "#EFF4E8",
    alignItems: "center",
    justifyContent: "center",
  },

  contactContent: {
    flex: 1,
  },

  contactLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#89958B",
    marginBottom: 4,
  },

  contactValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#183D30",
  },

  divider: {
    height: 1,
    backgroundColor: "#EDF0E9",
    marginVertical: 11,
  },

  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#EFF4E8",
    borderWidth: 1,
    borderColor: "#E1EBD5",
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 11,
  },

  tagText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#355B43",
  },

  noSkills: {
    alignItems: "center",
    paddingVertical: 12,
  },

  noSkillsText: {
    marginTop: 9,
    fontSize: 12,
    fontWeight: "700",
    color: "#526157",
    textAlign: "center",
  },

  noSkillsHint: {
    marginTop: 5,
    fontSize: 11,
    color: "#89958B",
  },

  settingsButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#E5EADF",
    padding: 13,
    marginBottom: 12,
  },

  settingsButtonIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  settingsButtonContent: {
    flex: 1,
  },

  settingsButtonTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: "#183D30",
  },

  settingsButtonSubtitle: {
    fontSize: 10,
    color: "#89958B",
    marginTop: 4,
  },

  logoutButton: {
    minHeight: 49,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F0DAD5",
    backgroundColor: "#FDF7F5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 5,
  },

  logoutButtonText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#B65C4C",
  },

  footerText: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
    color: "#A1AB9D",
  },
});
