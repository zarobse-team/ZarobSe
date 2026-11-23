import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";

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
  TouchableWithoutFeedback,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { API_URL } from "../../../constants/api";

type ReviewStatusResponse = {
  reviewed: boolean;
  review: {
    _id: string;
    rating: number;
    comment?: string;
  } | null;
};

export default function JobReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [existingRating, setExistingRating] = useState<number | null>(null);
  const [existingComment, setExistingComment] = useState("");
  const [commentFocused, setCommentFocused] = useState(false);

  const fetchReviewStatus = async () => {
    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/review`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let data: ReviewStatusResponse | null = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok || !data) {
        Alert.alert("Błąd", "Nie udało się pobrać informacji o opinii.");
        return;
      }

      setAlreadyReviewed(data.reviewed);

      if (data.review) {
        setExistingRating(data.review.rating);
        setExistingComment(data.review.comment ?? "");
      }
    } catch (error) {
      console.error("Fetch review status error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchReviewStatus();
    }
  }, [id]);

  const submitReview = async () => {
    if (submitting) return;

    Keyboard.dismiss();
    setCommentFocused(false);

    if (rating < 1 || rating > 5) {
      Alert.alert("Wybierz ocenę", "Wybierz od 1 do 5 gwiazdek.");
      return;
    }

    if (comment.trim().length > 1000) {
      Alert.alert("Błąd", "Komentarz może mieć maksymalnie 1000 znaków.");
      return;
    }

    try {
      setSubmitting(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się wystawić opinii.");
        return;
      }

      setAlreadyReviewed(true);
      setExistingRating(rating);
      setExistingComment(comment.trim());

      Alert.alert("Gotowe!", "Twoja opinia została wystawiona.", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Submit review error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (value: number, interactive = false) => (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) =>
        interactive ? (
          <Pressable
            key={star}
            onPress={() => setRating(star)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Ocena ${star} na 5`}
          >
            <Ionicons
              name={star <= value ? "star" : "star-outline"}
              size={42}
              color={star <= value ? "#E9A928" : "#D5DCCF"}
            />
          </Pressable>
        ) : (
          <Ionicons
            key={star}
            name={star <= value ? "star" : "star-outline"}
            size={34}
            color={star <= value ? "#E9A928" : "#D5DCCF"}
          />
        ),
      )}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#24513D" />
          <Text style={styles.loadingText}>Ładowanie opinii...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => {
              Keyboard.dismiss();
              router.back();
            }}
          >
            <Ionicons name="arrow-back" size={22} color="#183D30" />
          </Pressable>

          <Text style={styles.headerTitle}>Opinie</Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
          showsVerticalScrollIndicator={false}
        >
          <TouchableWithoutFeedback
            onPress={() => {
              Keyboard.dismiss();
              setCommentFocused(false);
            }}
            accessible={false}
          >
            <View>
              <View style={styles.hero}>
                <View style={styles.iconWrapper}>
                  <Ionicons name="star" size={34} color="#E9A928" />
                </View>

                <Text style={styles.title}>
                  {alreadyReviewed
                    ? "Twoja opinia"
                    : "Jak oceniasz współpracę?"}
                </Text>

                <Text style={styles.subtitle}>
                  {alreadyReviewed
                    ? "Opinia dla tego zlecenia została już wystawiona."
                    : "Twoja opinia pomaga innym użytkownikom podejmować lepsze decyzje."}
                </Text>
              </View>

              {alreadyReviewed ? (
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <View style={styles.smallIcon}>
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#24513D"
                      />
                    </View>
                    <Text style={styles.reviewCardTitle}>
                      Wystawiona opinia
                    </Text>
                  </View>

                  {renderStars(existingRating ?? 0)}

                  <Text style={styles.ratingDescription}>
                    {existingRating ? `${existingRating} na 5 gwiazdek` : ""}
                  </Text>

                  <View style={styles.commentDivider} />

                  <Text style={styles.commentLabel}>Twój komentarz</Text>

                  <Text style={styles.existingComment}>
                    {existingComment || "Nie dodano komentarza."}
                  </Text>
                </View>
              ) : (
                <View style={styles.formCard}>
                  <Text style={styles.sectionTitle}>Twoja ocena</Text>

                  <Text style={styles.sectionDescription}>
                    Wybierz liczbę gwiazdek
                  </Text>

                  {renderStars(rating, true)}

                  <Text style={styles.ratingDescription}>
                    {rating === 0
                      ? "Dotknij gwiazdki, aby ocenić"
                      : rating === 1
                        ? "Bardzo słabo"
                        : rating === 2
                          ? "Słabo"
                          : rating === 3
                            ? "Przeciętnie"
                            : rating === 4
                              ? "Dobrze"
                              : "Świetnie!"}
                  </Text>

                  <View style={styles.commentDivider} />

                  <View style={styles.commentHeader}>
                    <Text style={styles.sectionTitle}>Komentarz</Text>
                    <Text style={styles.optionalLabel}>Opcjonalnie</Text>
                  </View>

                  <Text style={styles.sectionDescription}>
                    Napisz kilka słów o przebiegu współpracy.
                  </Text>

                  <TextInput
                    value={comment}
                    onChangeText={setComment}
                    onFocus={() => setCommentFocused(true)}
                    onBlur={() => setCommentFocused(false)}
                    placeholder="Jak przebiegła współpraca?"
                    placeholderTextColor="#98A69B"
                    style={styles.commentInput}
                    multiline
                    maxLength={1000}
                    textAlignVertical="top"
                    returnKeyType="default"
                    blurOnSubmit={false}
                  />

                  <View style={styles.inputFooter}>
                    <Text style={styles.charactersCount}>
                      {comment.length}/1000
                    </Text>

                    {commentFocused && (
                      <Pressable
                        style={styles.dismissKeyboardButton}
                        onPress={() => {
                          Keyboard.dismiss();
                          setCommentFocused(false);
                        }}
                      >
                        <Ionicons name="checkmark" size={17} color="#24513D" />
                        <Text style={styles.dismissKeyboardText}>Gotowe</Text>
                      </Pressable>
                    )}
                  </View>

                  <Pressable
                    style={[
                      styles.submitButton,
                      (rating === 0 || submitting) &&
                        styles.submitButtonDisabled,
                    ]}
                    onPress={submitReview}
                    disabled={rating === 0 || submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="star" size={19} color="#FFFFFF" />
                        <Text style={styles.submitButtonText}>
                          Wystaw opinię
                        </Text>
                      </>
                    )}
                  </Pressable>

                  <Text style={styles.footerNote}>
                    Możesz wystawić jedną opinię dla danego zlecenia.
                  </Text>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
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
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },

  loadingText: {
    color: "#718176",
    fontSize: 14,
    fontWeight: "500",
  },

  header: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#E8EEE5",
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    color: "#183D30",
    fontSize: 17,
    fontWeight: "800",
  },

  headerSpacer: {
    width: 42,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 40,
  },

  hero: {
    alignItems: "center",
    marginBottom: 28,
  },

  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: "#FFF4D9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  title: {
    color: "#183D30",
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "800",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 9,
    color: "#718176",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    maxWidth: 310,
  },

  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: "#E8EDE4",
  },

  sectionTitle: {
    color: "#183D30",
    fontSize: 17,
    fontWeight: "800",
  },

  sectionDescription: {
    color: "#87948A",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 17,
  },

  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginVertical: 8,
  },

  ratingDescription: {
    textAlign: "center",
    color: "#718176",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 8,
  },

  commentDivider: {
    height: 1,
    backgroundColor: "#EDF0E9",
    marginVertical: 24,
  },

  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  optionalLabel: {
    color: "#94A196",
    fontSize: 12,
    fontWeight: "600",
  },

  commentInput: {
    minHeight: 145,
    backgroundColor: "#F8FAF6",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E3EAE0",
    padding: 15,
    fontSize: 15,
    lineHeight: 22,
    color: "#183D30",
  },

  inputFooter: {
    minHeight: 34,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },

  charactersCount: {
    color: "#98A69B",
    fontSize: 12,
  },

  dismissKeyboardButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: "#EAF1E6",
  },

  dismissKeyboardText: {
    color: "#24513D",
    fontSize: 13,
    fontWeight: "700",
  },

  submitButton: {
    marginTop: 20,
    minHeight: 56,
    borderRadius: 17,
    backgroundColor: "#24513D",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  submitButtonDisabled: {
    opacity: 0.45,
  },

  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  footerNote: {
    color: "#98A69B",
    fontSize: 12,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 18,
  },

  reviewCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: "#E8EDE4",
  },

  reviewCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginBottom: 18,
  },

  smallIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#EAF1E6",
    alignItems: "center",
    justifyContent: "center",
  },

  reviewCardTitle: {
    color: "#183D30",
    fontSize: 16,
    fontWeight: "800",
  },

  commentLabel: {
    color: "#183D30",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 9,
  },

  existingComment: {
    color: "#526257",
    fontSize: 15,
    lineHeight: 23,
  },
});
