import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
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

type PublicUser = {
  _id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  city?: string;
  bio?: string;
  createdAt?: string;
  stats: {
    postedJobs: number;
    completedJobs: number;
    rating: number | null;
    reviewsCount: number;
  };
};

type ReviewUser = {
  _id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
};

type ReviewJob = {
  _id: string;
  title: string;
};

type Review = {
  _id: string;
  rating: number;
  comment?: string;
  reviewer: ReviewUser;
  job?: ReviewJob;
  createdAt: string;
};

type ReviewsResponse = {
  reviews: Review[];
  averageRating: number;
  reviewsCount: number;
};

export default function PublicUserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [user, setUser] = useState<PublicUser | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const [userResponse, reviewsResponse] = await Promise.all([
        fetch(`${API_URL}/api/users/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),

        fetch(`${API_URL}/api/users/${id}/reviews`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      let userData;
      let reviewsData: ReviewsResponse | null = null;

      try {
        userData = await userResponse.json();
      } catch {
        userData = {};
      }

      try {
        reviewsData = await reviewsResponse.json();
      } catch {
        reviewsData = null;
      }

      if (!userResponse.ok) {
        Alert.alert(
          "Błąd",
          userData.message || "Nie udało się pobrać profilu użytkownika.",
        );
        return;
      }

      setUser(userData);

      if (reviewsResponse.ok && reviewsData) {
        setReviews(reviewsData.reviews ?? []);
        setAverageRating(reviewsData.averageRating ?? 0);
        setReviewsCount(reviewsData.reviewsCount ?? 0);
      } else {
        setReviews([]);
        setAverageRating(0);
        setReviewsCount(0);
      }
    } catch (error) {
      console.error("Public user profile error:", error);
      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchUser();
    }
  }, [id]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("pl-PL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#183D30" />
          <Text style={styles.loadingText}>Wczytywanie profilu...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <View style={styles.errorIcon}>
            <Ionicons name="person-outline" size={30} color="#183D30" />
          </View>
          <Text style={styles.errorTitle}>Nie udało się pobrać profilu</Text>
          <Text style={styles.errorText}>
            Spróbuj wrócić i otworzyć profil ponownie.
          </Text>
          <Pressable style={styles.errorButton} onPress={() => router.back()}>
            <Text style={styles.errorButtonText}>Wróć</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.topBar}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={21} color="#183D30" />
          </Pressable>

          <Text style={styles.topBarTitle}>Profil użytkownika</Text>

          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.profileCard}>
          <View style={styles.profileDecorCircle} />

          <View style={styles.avatarWrapper}>
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={43} color="#183D30" />
              </View>
            )}

            <View style={styles.verifiedDecoration}>
              <Ionicons name="person" size={12} color="#183D30" />
            </View>
          </View>

          <Text style={styles.profileEyebrow}>PROFIL SPOŁECZNOŚCI</Text>

          <Text style={styles.name}>
            {user.firstName} {user.lastName}
          </Text>

          {user.city ? (
            <View style={styles.cityRow}>
              <Ionicons name="location-outline" size={16} color="#D5E4D5" />
              <Text style={styles.city}>{user.city}</Text>
            </View>
          ) : null}

          <View style={styles.profileRating}>
            <Ionicons name="star" size={17} color="#C5E86C" />
            <Text style={styles.profileRatingValue}>
              {reviewsCount > 0 ? averageRating.toFixed(1) : "Brak ocen"}
            </Text>

            {reviewsCount > 0 && (
              <Text style={styles.profileRatingCount}>
                · {reviewsCount} {reviewsCount === 1 ? "opinia" : "opinii"}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Ionicons name="megaphone-outline" size={19} color="#183D30" />
            </View>

            <Text style={styles.statNumber}>{user.stats?.postedJobs ?? 0}</Text>

            <Text style={styles.statLabel}>Wystawione</Text>
            <Text style={styles.statDescription}>zlecenia</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Ionicons
                name="checkmark-done-outline"
                size={20}
                color="#183D30"
              />
            </View>

            <Text style={styles.statNumber}>
              {user.stats?.completedJobs ?? 0}
            </Text>

            <Text style={styles.statLabel}>Zakończone</Text>
            <Text style={styles.statDescription}>zlecenia</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionIcon}>
              <Ionicons name="person-outline" size={18} color="#183D30" />
            </View>
            <Text style={styles.sectionTitle}>O użytkowniku</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.bio}>
              {user.bio?.trim()
                ? user.bio
                : "Użytkownik nie dodał jeszcze opisu."}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.reviewsHeader}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Ionicons name="star-outline" size={18} color="#183D30" />
              </View>
              <Text style={styles.sectionTitle}>Opinie</Text>
            </View>

            {reviewsCount > 0 && (
              <View style={styles.reviewsSummary}>
                <Ionicons name="star" size={15} color="#D4A72C" />
                <Text style={styles.reviewsSummaryText}>
                  {averageRating.toFixed(1)}
                </Text>
                <Text style={styles.reviewsSummaryCount}>({reviewsCount})</Text>
              </View>
            )}
          </View>

          {reviews.length === 0 ? (
            <View style={styles.emptyReviewsCard}>
              <View style={styles.emptyReviewsIcon}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={28}
                  color="#718071"
                />
              </View>

              <Text style={styles.emptyReviewsTitle}>Brak opinii</Text>

              <Text style={styles.emptyText}>
                Ten użytkownik nie ma jeszcze opinii od innych osób.
              </Text>
            </View>
          ) : (
            reviews.map((review) => (
              <View key={review._id} style={styles.reviewCard}>
                <View style={styles.reviewTopRow}>
                  <View style={styles.reviewerRow}>
                    {review.reviewer?.avatar ? (
                      <Image
                        source={{ uri: review.reviewer.avatar }}
                        style={styles.reviewerAvatar}
                      />
                    ) : (
                      <View style={styles.reviewerAvatarPlaceholder}>
                        <Ionicons name="person" size={19} color="#183D30" />
                      </View>
                    )}

                    <View style={styles.reviewerInfo}>
                      <Text style={styles.reviewerName}>
                        {review.reviewer?.firstName} {review.reviewer?.lastName}
                      </Text>

                      <Text style={styles.reviewDate}>
                        {formatDate(review.createdAt)}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= review.rating ? "star" : "star-outline"}
                      size={17}
                      color="#D4A72C"
                    />
                  ))}

                  <Text style={styles.reviewRating}>{review.rating}/5</Text>
                </View>

                {review.comment?.trim() ? (
                  <Text style={styles.reviewComment}>{review.comment}</Text>
                ) : (
                  <Text style={styles.noComment}>Bez komentarza</Text>
                )}

                {review.job?.title ? (
                  <View style={styles.jobRow}>
                    <Ionicons
                      name="briefcase-outline"
                      size={15}
                      color="#718071"
                    />

                    <Text style={styles.jobTitle} numberOfLines={1}>
                      {review.job.title}
                    </Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: "#718071",
    fontWeight: "600",
  },

  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#183D30",
    textAlign: "center",
  },

  errorText: {
    fontSize: 13,
    lineHeight: 20,
    color: "#718071",
    textAlign: "center",
    marginTop: 7,
  },

  errorButton: {
    backgroundColor: "#C5E86C",
    borderRadius: 13,
    paddingHorizontal: 28,
    paddingVertical: 13,
    marginTop: 20,
  },

  errorButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#183D30",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 45,
  },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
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

  profileCard: {
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
    backgroundColor: "#183D30",
    borderRadius: 25,
    paddingHorizontal: 22,
    paddingTop: 27,
    paddingBottom: 25,
  },

  profileDecorCircle: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(255,255,255,0.045)",
    top: -95,
    right: -55,
  },

  avatarWrapper: {
    position: "relative",
    marginBottom: 15,
  },

  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 4,
    borderColor: "#C5E86C",
  },

  avatarPlaceholder: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 4,
    borderColor: "#C5E86C",
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  verifiedDecoration: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#C5E86C",
    borderWidth: 2,
    borderColor: "#183D30",
    alignItems: "center",
    justifyContent: "center",
  },

  profileEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: "#C5E86C",
    marginBottom: 7,
  },

  name: {
    fontSize: 24,
    lineHeight: 31,
    fontWeight: "900",
    color: "#FFFFFF",
    textAlign: "center",
  },

  cityRow: {
    marginTop: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  city: {
    fontSize: 13,
    fontWeight: "500",
    color: "#D5E4D5",
  },

  profileRating: {
    marginTop: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },

  profileRatingValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  profileRatingCount: {
    fontSize: 12,
    color: "#D5E4D5",
  },

  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },

  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#E8EDE3",
    paddingVertical: 16,
    alignItems: "center",
  },

  statIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },

  statNumber: {
    fontSize: 25,
    fontWeight: "900",
    color: "#183D30",
  },

  statLabel: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "800",
    color: "#526253",
  },

  statDescription: {
    marginTop: 2,
    fontSize: 10,
    color: "#94A397",
  },

  section: {
    marginTop: 25,
  },

  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#183D30",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E8EDE3",
    padding: 17,
    marginTop: 12,
  },

  bio: {
    fontSize: 14,
    lineHeight: 22,
    color: "#526253",
  },

  reviewsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
  },

  reviewsSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F0F3EA",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  reviewsSummaryText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#183D30",
  },

  reviewsSummaryCount: {
    fontSize: 12,
    color: "#718071",
  },

  emptyReviewsCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#E8EDE3",
    paddingHorizontal: 20,
    paddingVertical: 27,
  },

  emptyReviewsIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  emptyReviewsTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#183D30",
  },

  emptyText: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 19,
    color: "#879486",
    textAlign: "center",
  },

  reviewCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#E8EDE3",
    padding: 16,
    marginBottom: 11,
  },

  reviewTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  reviewerRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  reviewerAvatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
  },

  reviewerAvatarPlaceholder: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  reviewerInfo: {
    marginLeft: 11,
    flex: 1,
  },

  reviewerName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#183D30",
  },

  reviewDate: {
    marginTop: 4,
    fontSize: 11,
    color: "#94A397",
  },

  starsRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },

  reviewRating: {
    marginLeft: 5,
    fontSize: 12,
    fontWeight: "800",
    color: "#526253",
  },

  reviewComment: {
    marginTop: 11,
    fontSize: 13,
    lineHeight: 21,
    color: "#526253",
  },

  noComment: {
    marginTop: 11,
    fontSize: 12,
    fontStyle: "italic",
    color: "#94A397",
  },

  jobRow: {
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: "#EEF1EA",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  jobTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: "#718071",
  },
});
