import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { API_URL } from "../../constants/api";

type UserData = {
  _id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  city?: string;
  bio?: string;
};

type Job = {
  _id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  budget: number;
  images?: string[];
  status: "open" | "assigned" | "in_progress" | "completed" | "cancelled";
  completionRequested: boolean;
  author: UserData;
  assignedTo?: UserData | null;
  createdAt: string;
  updatedAt: string;
};

type CurrentUser = {
  _id: string;
};

type ApplicationResponse = {
  applied: boolean;
  application: {
    _id: string;
    status: "pending" | "accepted" | "rejected";
  } | null;
};

type JobApplication = {
  _id: string;
  status: "pending" | "accepted" | "rejected";
  applicant: UserData;
  createdAt: string;
};

type ReviewStatusResponse = {
  reviewed: boolean;
  review: {
    _id: string;
    rating: number;
    comment?: string;
  } | null;
};

const statusLabels: Record<string, string> = {
  open: "Otwarte",
  assigned: "Przydzielone",
  in_progress: "W trakcie",
  completed: "Zakończone",
  cancelled: "Anulowane",
};

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const [job, setJob] = useState<Job | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);

  const [menuVisible, setMenuVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);

  const [applicationStatus, setApplicationStatus] = useState<
    "pending" | "accepted" | "rejected" | null
  >(null);

  const [withdrawing, setWithdrawing] = useState(false);
  const [applications, setApplications] = useState<JobApplication[]>([]);

  const [acceptingApplicationId, setAcceptingApplicationId] = useState<
    string | null
  >(null);

  const [startingJob, setStartingJob] = useState(false);
  const [requestingCompletion, setRequestingCompletion] = useState(false);
  const [completingJob, setCompletingJob] = useState(false);
  const [cancellingJob, setCancellingJob] = useState(false);

  const [hasReviewed, setHasReviewed] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const [jobResponse, userResponse] = await Promise.all([
        fetch(`${API_URL}/api/jobs/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const jobData = await jobResponse.json();
      const userData = (await userResponse.json()) as CurrentUser;

      if (!jobResponse.ok) {
        Alert.alert(
          "Błąd",
          jobData.message || "Nie udało się pobrać zlecenia.",
        );
        return;
      }

      if (!userResponse.ok) {
        Alert.alert("Błąd", "Nie udało się pobrać danych użytkownika.");
        return;
      }

      setJob(jobData);
      setCurrentUserId(userData._id);

      const isOwner = jobData.author?._id === userData._id;
      const isAssignedWorker = jobData.assignedTo?._id === userData._id;

      if (jobData.status === "completed" && (isOwner || isAssignedWorker)) {
        try {
          const reviewResponse = await fetch(
            `${API_URL}/api/jobs/${id}/review`,
            {
              headers: { Authorization: `Bearer ${token}` },
            },
          );

          if (reviewResponse.ok) {
            const reviewData =
              (await reviewResponse.json()) as ReviewStatusResponse;
            setHasReviewed(reviewData.reviewed);
          } else {
            setHasReviewed(false);
          }
        } catch (error) {
          console.error("Fetch review status error:", error);
          setHasReviewed(false);
        }
      } else {
        setHasReviewed(false);
      }

      if (isOwner) {
        setHasApplied(false);
        setApplicationStatus(null);

        const applicationsResponse = await fetch(
          `${API_URL}/api/jobs/${id}/applications`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        const applicationsData = await applicationsResponse.json();

        if (applicationsResponse.ok) {
          setApplications(applicationsData);
        } else {
          setApplications([]);
        }
      } else {
        setApplications([]);

        const applicationResponse = await fetch(
          `${API_URL}/api/jobs/${id}/application`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        const applicationData =
          (await applicationResponse.json()) as ApplicationResponse;

        if (applicationResponse.ok) {
          setHasApplied(applicationData.applied);
          setApplicationStatus(applicationData.application?.status ?? null);
          setApplicationId(applicationData.application?._id ?? null);
        }
      }
    } catch (error) {
      console.error("Job details error:", error);
      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (id) {
        fetchData();
      }
      setMenuVisible(false);
    }, [id]),
  );

  const handleApply = async () => {
    try {
      setApplying(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/apply`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się wysłać zgłoszenia.");
        return;
      }

      setHasApplied(true);
      setApplicationStatus("pending");
      await fetchData();

      Alert.alert("Gotowe", "Zgłoszenie zostało wysłane.");
    } catch (error) {
      console.error("Apply to job error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setApplying(false);
    }
  };

  const withdrawApplication = async () => {
    try {
      setWithdrawing(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/application`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert(
          "Błąd",
          data.message || "Nie udało się wycofać zgłoszenia.",
        );
        return;
      }

      setHasApplied(false);
      setApplicationStatus(null);
      setApplicationId(null);

      Alert.alert("Gotowe", "Zgłoszenie zostało wycofane.");
    } catch (error) {
      console.error("Withdraw application error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setWithdrawing(false);
    }
  };

  const handleWithdrawApplication = () => {
    Alert.alert(
      "Wycofaj zgłoszenie",
      "Czy na pewno chcesz wycofać swoje zgłoszenie?",
      [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Wycofaj",
          style: "destructive",
          onPress: withdrawApplication,
        },
      ],
    );
  };

  const acceptApplication = async (applicationId: string) => {
    try {
      setAcceptingApplicationId(applicationId);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/jobs/applications/${applicationId}/accept`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się wybrać kandydata.");
        return;
      }

      Alert.alert("Gotowe", "Kandydat został wybrany.");
      await fetchData();
    } catch (error) {
      console.error("Accept application error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setAcceptingApplicationId(null);
    }
  };

  const handleAcceptApplication = (
    applicationId: string,
    firstName: string,
    lastName: string,
  ) => {
    Alert.alert(
      "Wybierz wykonawcę",
      `Czy na pewno chcesz wybrać ${firstName} ${lastName} do tego zlecenia?`,
      [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Wybierz",
          onPress: () => acceptApplication(applicationId),
        },
      ],
    );
  };
  const startJob = async () => {
    try {
      setStartingJob(true);
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/start`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert(
          "Błąd",
          data.message || "Nie udało się rozpocząć zlecenia.",
        );
        return;
      }

      Alert.alert("Gotowe", "Zlecenie zostało rozpoczęte.");
      await fetchData();
    } catch (error) {
      console.error("Start job error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setStartingJob(false);
    }
  };

  const handleStartJob = () => {
    Alert.alert(
      "Rozpocznij zlecenie",
      "Czy na pewno chcesz rozpocząć realizację tego zlecenia?",
      [
        { text: "Anuluj", style: "cancel" },
        { text: "Rozpocznij", onPress: startJob },
      ],
    );
  };

  const requestCompletion = async () => {
    try {
      setRequestingCompletion(true);
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/jobs/${id}/request-completion`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert(
          "Błąd",
          data.message || "Nie udało się oznaczyć zlecenia jako wykonanego.",
        );
        return;
      }

      Alert.alert("Gotowe", "Zlecenie zostało oznaczone jako wykonane.");
      await fetchData();
    } catch (error) {
      console.error("Request completion error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setRequestingCompletion(false);
    }
  };

  const handleRequestCompletion = () => {
    Alert.alert(
      "Oznacz jako wykonane",
      "Czy na pewno zakończyłeś realizację tego zlecenia?",
      [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Oznacz jako wykonane",
          onPress: requestCompletion,
        },
      ],
    );
  };

  const completeJob = async () => {
    try {
      setCompletingJob(true);
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/complete`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert(
          "Błąd",
          data.message || "Nie udało się zakończyć zlecenia.",
        );
        return;
      }

      Alert.alert("Gotowe", "Zlecenie zostało zakończone.");
      await fetchData();
    } catch (error) {
      console.error("Complete job error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setCompletingJob(false);
    }
  };

  const handleCompleteJob = () => {
    Alert.alert(
      "Potwierdź zakończenie",
      "Czy potwierdzasz, że zlecenie zostało wykonane?",
      [
        { text: "Anuluj", style: "cancel" },
        { text: "Potwierdź", onPress: completeJob },
      ],
    );
  };

  const cancelJob = async () => {
    try {
      setCancellingJob(true);
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się anulować zlecenia.");
        return;
      }

      Alert.alert("Gotowe", "Zlecenie zostało anulowane.");
      await fetchData();
    } catch (error) {
      console.error("Cancel job error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setCancellingJob(false);
    }
  };

  const handleCancelJob = () => {
    Alert.alert(
      "Anuluj zlecenie",
      "Czy na pewno chcesz anulować to zlecenie? Zlecenie pozostanie w historii, ale nie będzie już realizowane.",
      [
        { text: "Nie", style: "cancel" },
        {
          text: "Anuluj zlecenie",
          style: "destructive",
          onPress: cancelJob,
        },
      ],
    );
  };

  const deleteJob = async () => {
    try {
      setDeleting(true);
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się usunąć zlecenia.");
        return;
      }

      Alert.alert("Gotowe", "Zlecenie zostało usunięte.", [
        {
          text: "OK",
          onPress: () => router.replace("/(tabs)/my-jobs"),
        },
      ]);
    } catch (error) {
      console.error("Delete job error:", error);
      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDelete = () => {
    setMenuVisible(false);

    Alert.alert(
      "Usuń zlecenie",
      "Czy na pewno chcesz usunąć to zlecenie? Tej operacji nie można cofnąć.",
      [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Usuń",
          style: "destructive",
          onPress: deleteJob,
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <StatusBar style="dark" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#527A3A" />
        </View>
      </SafeAreaView>
    );
  }

  if (!job) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <StatusBar style="dark" />
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Nie udało się pobrać zlecenia.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = job.author?._id === currentUserId;
  const isAssignedWorker = job.assignedTo?._id === currentUserId;
  const isJobParticipant = isOwner || isAssignedWorker;
  const heroImage = job.images?.[0];
  const extraImages = job.images?.slice(1) ?? [];

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.heroWrapper}>
          {heroImage ? (
            <ImageBackground
              source={{ uri: heroImage }}
              style={styles.heroImage}
              imageStyle={styles.heroImageStyle}
            >
              <View style={styles.heroShade} />

              <View style={[styles.heroHeader, { paddingTop: insets.top + 8 }]}>
                <Pressable
                  style={styles.heroNavButton}
                  onPress={() => router.back()}
                >
                  <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
                </Pressable>

                {isOwner && job.status === "open" && (
                  <View style={styles.menuWrapper}>
                    <Pressable
                      style={styles.heroNavButton}
                      onPress={() => setMenuVisible((current) => !current)}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={23}
                        color="#FFFFFF"
                      />
                    </Pressable>

                    {menuVisible && (
                      <View style={styles.dropdownMenu}>
                        <Pressable
                          style={styles.menuItem}
                          onPress={() => {
                            setMenuVisible(false);
                            router.push({
                              pathname: "/job/edit/[id]",
                              params: { id: job._id },
                            });
                          }}
                        >
                          <Ionicons
                            name="create-outline"
                            size={19}
                            color="#183D30"
                          />
                          <Text style={styles.menuItemText}>Edytuj</Text>
                        </Pressable>

                        <View style={styles.menuDivider} />

                        <Pressable
                          style={styles.menuItem}
                          onPress={handleDelete}
                          disabled={deleting}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={19}
                            color="#DC2626"
                          />
                          <Text style={styles.deleteMenuText}>Usuń</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                )}
              </View>

              <View style={styles.heroBottom}>
                <View style={styles.heroTags}>
                  <View style={styles.heroCategory}>
                    <Text style={styles.heroCategoryText}>{job.category}</Text>
                  </View>

                  <View style={styles.heroStatus}>
                    <View style={styles.statusDot} />
                    <Text style={styles.heroStatusText}>
                      {statusLabels[job.status] ?? job.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.heroTitle}>{job.title}</Text>

                <View style={styles.heroLocation}>
                  <Ionicons name="location-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.heroLocationText}>{job.city}</Text>
                </View>
              </View>
            </ImageBackground>
          ) : (
            <View style={[styles.heroImage, styles.heroFallback]}>
              <View style={styles.heroFallbackPattern}>
                <Ionicons
                  name="leaf-outline"
                  size={160}
                  color="rgba(255,255,255,0.07)"
                />
              </View>

              <View style={[styles.heroHeader, { paddingTop: insets.top + 8 }]}>
                <Pressable
                  style={styles.heroNavButton}
                  onPress={() => router.back()}
                >
                  <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
                </Pressable>

                {isOwner && job.status === "open" && (
                  <View style={styles.menuWrapper}>
                    <Pressable
                      style={styles.heroNavButton}
                      onPress={() => setMenuVisible((current) => !current)}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={23}
                        color="#FFFFFF"
                      />
                    </Pressable>

                    {menuVisible && (
                      <View style={styles.dropdownMenu}>
                        <Pressable
                          style={styles.menuItem}
                          onPress={() => {
                            setMenuVisible(false);
                            router.push({
                              pathname: "/job/edit/[id]",
                              params: { id: job._id },
                            });
                          }}
                        >
                          <Ionicons
                            name="create-outline"
                            size={19}
                            color="#183D30"
                          />
                          <Text style={styles.menuItemText}>Edytuj</Text>
                        </Pressable>

                        <View style={styles.menuDivider} />

                        <Pressable
                          style={styles.menuItem}
                          onPress={handleDelete}
                          disabled={deleting}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={19}
                            color="#DC2626"
                          />
                          <Text style={styles.deleteMenuText}>Usuń</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                )}
              </View>

              <View style={styles.heroBottom}>
                <View style={styles.heroTags}>
                  <View style={styles.heroCategory}>
                    <Text style={styles.heroCategoryText}>{job.category}</Text>
                  </View>

                  <View style={styles.heroStatus}>
                    <View style={styles.statusDot} />
                    <Text style={styles.heroStatusText}>
                      {statusLabels[job.status] ?? job.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.heroTitle}>{job.title}</Text>

                <View style={styles.heroLocation}>
                  <Ionicons name="location-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.heroLocationText}>{job.city}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.floatingPrice}>
            <View>
              <Text style={styles.priceCaption}>BUDŻET ZLECENIA</Text>
              <Text style={styles.priceValue}>{job.budget} zł</Text>
            </View>

            <View style={styles.priceIcon}>
              <Ionicons name="wallet-outline" size={24} color="#183D30" />
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.quickInfoRow}>
            <View style={styles.quickInfo}>
              <View style={styles.quickInfoIcon}>
                <Ionicons name="location-outline" size={18} color="#527A3A" />
              </View>
              <View>
                <Text style={styles.quickInfoLabel}>MIEJSCE</Text>
                <Text style={styles.quickInfoValue}>{job.city}</Text>
              </View>
            </View>

            <View style={styles.quickInfoDivider} />

            <View style={styles.quickInfo}>
              <View style={styles.quickInfoIcon}>
                <Ionicons name="time-outline" size={18} color="#527A3A" />
              </View>
              <View>
                <Text style={styles.quickInfoLabel}>STATUS</Text>
                <Text style={styles.quickInfoValue}>
                  {statusLabels[job.status] ?? job.status}
                </Text>
              </View>
            </View>
          </View>

          {extraImages.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Więcej zdjęć</Text>
                <Text style={styles.sectionEyebrow}>
                  {extraImages.length}{" "}
                  {extraImages.length === 1 ? "ZDJĘCIE" : "ZDJĘCIA"}
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.imagesGallery}
              >
                {extraImages.map((imageUrl, index) => (
                  <Image
                    key={`${imageUrl}-${index}`}
                    source={{ uri: imageUrl }}
                    style={styles.jobImage}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>O tym zleceniu</Text>
              <Text style={styles.sectionEyebrow}>SZCZEGÓŁY</Text>
            </View>

            <View style={styles.descriptionWrap}>
              <Text style={styles.description}>{job.description}</Text>
            </View>
          </View>
          {!isOwner && (
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Zleceniodawca</Text>
                <Text style={styles.sectionEyebrow}>AUTOR</Text>
              </View>

              <Pressable
                style={styles.personCard}
                onPress={() =>
                  router.push({
                    pathname: "/user/[id]",
                    params: { id: job.author._id },
                  })
                }
              >
                {job.author?.avatar ? (
                  <Image
                    source={{ uri: job.author.avatar }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={25} color="#527A3A" />
                  </View>
                )}

                <View style={styles.personInfo}>
                  <Text style={styles.personName}>
                    {job.author?.firstName} {job.author?.lastName}
                  </Text>
                  {job.author?.city ? (
                    <Text style={styles.personCity}>{job.author.city}</Text>
                  ) : null}
                </View>

                <View style={styles.personArrow}>
                  <Ionicons name="chevron-forward" size={18} color="#183D30" />
                </View>
              </Pressable>
            </View>
          )}

          {job.assignedTo && job.status !== "open" && (
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Wykonawca</Text>
                <Text style={styles.sectionEyebrow}>WYBRANA OSOBA</Text>
              </View>

              <Pressable
                style={styles.personCard}
                onPress={() =>
                  router.push({
                    pathname: "/user/[id]",
                    params: { id: job.assignedTo!._id },
                  })
                }
              >
                {job.assignedTo.avatar ? (
                  <Image
                    source={{ uri: job.assignedTo.avatar }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={25} color="#527A3A" />
                  </View>
                )}

                <View style={styles.personInfo}>
                  <Text style={styles.personName}>
                    {job.assignedTo.firstName} {job.assignedTo.lastName}
                  </Text>

                  {job.assignedTo.city ? (
                    <Text style={styles.personCity}>{job.assignedTo.city}</Text>
                  ) : null}
                </View>

                <View style={styles.personArrow}>
                  <Ionicons name="chevron-forward" size={18} color="#183D30" />
                </View>
              </Pressable>
            </View>
          )}

          {job.assignedTo && job.status !== "open" && isJobParticipant && (
            <View style={styles.chatSection}>
              <Pressable
                style={styles.chatButton}
                onPress={() =>
                  router.push({
                    pathname: "/job/chat/[id]",
                    params: { id: job._id },
                  })
                }
              >
                <View style={styles.chatIcon}>
                  <Ionicons
                    name="chatbubble-ellipses"
                    size={23}
                    color="#183D30"
                  />
                </View>

                <View style={styles.chatButtonContent}>
                  <Text style={styles.chatButtonTitle}>Przejdź do rozmowy</Text>
                  <Text style={styles.chatButtonSubtitle}>
                    Ustal szczegóły realizacji z drugą osobą
                  </Text>
                </View>

                <Ionicons name="arrow-forward" size={20} color="#183D30" />
              </Pressable>
            </View>
          )}

          {isOwner && job.status === "open" && (
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Kandydaci</Text>

                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {applications.length}
                  </Text>
                </View>
              </View>

              {applications.length > 0 ? (
                applications.map((application) => (
                  <View key={application._id} style={styles.applicationCard}>
                    <Pressable
                      style={styles.applicantRow}
                      onPress={() =>
                        router.push({
                          pathname: "/user/[id]",
                          params: { id: application.applicant._id },
                        })
                      }
                    >
                      {application.applicant.avatar ? (
                        <Image
                          source={{ uri: application.applicant.avatar }}
                          style={styles.applicantAvatar}
                        />
                      ) : (
                        <View style={styles.applicantAvatarPlaceholder}>
                          <Ionicons name="person" size={22} color="#527A3A" />
                        </View>
                      )}

                      <View style={styles.applicantInfo}>
                        <Text style={styles.applicantName}>
                          {application.applicant.firstName}{" "}
                          {application.applicant.lastName}
                        </Text>

                        {application.applicant.city ? (
                          <Text style={styles.applicantCity}>
                            {application.applicant.city}
                          </Text>
                        ) : null}
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={19}
                        color="#91A092"
                      />
                    </Pressable>

                    {application.status === "pending" && (
                      <>
                        <Pressable
                          style={styles.applicationChatButton}
                          onPress={() =>
                            router.push({
                              pathname: "/job/chat/[id]",
                              params: {
                                id: job._id,
                                applicationId: application._id,
                              },
                            })
                          }
                        >
                          <Ionicons
                            name="chatbubble-ellipses-outline"
                            size={18}
                            color="#355B32"
                          />
                          <Text style={styles.applicationChatButtonText}>
                            Porozmawiaj z kandydatem
                          </Text>
                        </Pressable>

                        <Pressable
                          style={[
                            styles.selectApplicantButton,
                            acceptingApplicationId !== null &&
                              styles.buttonDisabled,
                          ]}
                          disabled={acceptingApplicationId !== null}
                          onPress={() =>
                            handleAcceptApplication(
                              application._id,
                              application.applicant.firstName,
                              application.applicant.lastName,
                            )
                          }
                        >
                          <Text style={styles.selectApplicantButtonText}>
                            {acceptingApplicationId === application._id
                              ? "Wybieranie..."
                              : "Wybierz wykonawcę"}
                          </Text>

                          <Ionicons
                            name="arrow-forward"
                            size={18}
                            color="#183D30"
                          />
                        </Pressable>
                      </>
                    )}
                  </View>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="people-outline" size={27} color="#527A3A" />
                  </View>

                  <Text style={styles.emptyTitle}>Czekamy na zgłoszenia</Text>
                  <Text style={styles.emptyText}>
                    Gdy ktoś zainteresuje się Twoim zleceniem, jego zgłoszenie
                    pojawi się właśnie tutaj.
                  </Text>
                </View>
              )}
            </View>
          )}

          {isAssignedWorker && job.status === "assigned" && (
            <View style={styles.actionCard}>
              <View style={styles.actionIcon}>
                <Ionicons name="checkmark-circle" size={28} color="#183D30" />
              </View>

              <Text style={styles.actionEyebrow}>DOBRE WIEŚCI</Text>
              <Text style={styles.actionTitle}>To właśnie Ciebie wybrano!</Text>
              <Text style={styles.actionText}>
                Zleceniodawca wybrał Cię do realizacji tego zlecenia. Gdy
                będziesz gotowy, możesz rozpocząć pracę.
              </Text>

              <Pressable
                style={[
                  styles.primaryActionButton,
                  startingJob && styles.buttonDisabled,
                ]}
                onPress={handleStartJob}
                disabled={startingJob}
              >
                <Text style={styles.primaryActionButtonText}>
                  {startingJob ? "Rozpoczynanie..." : "Rozpocznij zlecenie"}
                </Text>
                <Ionicons name="arrow-forward" size={19} color="#183D30" />
              </Pressable>
            </View>
          )}

          {isAssignedWorker && job.status === "in_progress" && (
            <View style={styles.actionCard}>
              <View style={styles.actionIcon}>
                <Ionicons
                  name={
                    job.completionRequested
                      ? "time-outline"
                      : "construct-outline"
                  }
                  size={27}
                  color="#183D30"
                />
              </View>

              <Text style={styles.actionEyebrow}>REALIZACJA</Text>
              <Text style={styles.actionTitle}>
                {job.completionRequested
                  ? "Czekamy na potwierdzenie"
                  : "Czas na działanie!"}
              </Text>
              <Text style={styles.actionText}>
                {job.completionRequested
                  ? "Oznaczyłeś zlecenie jako wykonane. Zleceniodawca musi teraz potwierdzić zakończenie."
                  : "Gdy zakończysz realizację, oznacz zlecenie jako wykonane."}
              </Text>

              {!job.completionRequested && (
                <Pressable
                  style={[
                    styles.primaryActionButton,
                    requestingCompletion && styles.buttonDisabled,
                  ]}
                  onPress={handleRequestCompletion}
                  disabled={requestingCompletion}
                >
                  <Text style={styles.primaryActionButtonText}>
                    {requestingCompletion
                      ? "Zapisywanie..."
                      : "Oznacz jako wykonane"}
                  </Text>
                  <Ionicons name="checkmark" size={19} color="#183D30" />
                </Pressable>
              )}
            </View>
          )}

          {isOwner &&
            job.status === "in_progress" &&
            !job.completionRequested && (
              <View style={styles.actionCard}>
                <View style={styles.actionIcon}>
                  <Ionicons
                    name="construct-outline"
                    size={27}
                    color="#183D30"
                  />
                </View>

                <Text style={styles.actionEyebrow}>REALIZACJA</Text>
                <Text style={styles.actionTitle}>Zlecenie jest w trakcie</Text>
                <Text style={styles.actionText}>
                  Wykonawca realizuje zlecenie. Gdy oznaczy pracę jako wykonaną,
                  pojawi się tutaj możliwość potwierdzenia zakończenia.
                </Text>
              </View>
            )}

          {isOwner &&
            job.status === "in_progress" &&
            job.completionRequested && (
              <View style={styles.actionCard}>
                <View style={styles.actionIcon}>
                  <Ionicons
                    name="checkmark-done-circle"
                    size={28}
                    color="#183D30"
                  />
                </View>

                <Text style={styles.actionEyebrow}>DO POTWIERDZENIA</Text>
                <Text style={styles.actionTitle}>Praca została wykonana</Text>
                <Text style={styles.actionText}>
                  Wykonawca oznaczył zlecenie jako wykonane. Jeśli wszystko się
                  zgadza, potwierdź zakończenie.
                </Text>

                <Pressable
                  style={[
                    styles.primaryActionButton,
                    completingJob && styles.buttonDisabled,
                  ]}
                  onPress={handleCompleteJob}
                  disabled={completingJob}
                >
                  <Text style={styles.primaryActionButtonText}>
                    {completingJob
                      ? "Potwierdzanie..."
                      : "Potwierdź zakończenie"}
                  </Text>
                  <Ionicons name="checkmark-done" size={19} color="#183D30" />
                </Pressable>
              </View>
            )}

          {isOwner &&
            (job.status === "assigned" || job.status === "in_progress") && (
              <View style={styles.cancelSection}>
                <Pressable
                  style={[
                    styles.cancelJobButton,
                    cancellingJob && styles.buttonDisabled,
                  ]}
                  onPress={handleCancelJob}
                  disabled={cancellingJob}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={19}
                    color="#C24141"
                  />
                  <Text style={styles.cancelJobButtonText}>
                    {cancellingJob ? "Anulowanie..." : "Anuluj zlecenie"}
                  </Text>
                </Pressable>
              </View>
            )}

          {job.status === "cancelled" && (
            <View style={styles.actionCard}>
              <View style={styles.actionIcon}>
                <Ionicons
                  name="close-circle-outline"
                  size={28}
                  color="#C24141"
                />
              </View>
              <Text style={styles.actionTitle}>Zlecenie anulowane</Text>
              <Text style={styles.actionText}>
                To zlecenie zostało anulowane przez zleceniodawcę.
              </Text>
            </View>
          )}

          {job.status === "completed" && (
            <View style={styles.actionCard}>
              <View style={styles.actionIcon}>
                <Ionicons name="checkmark-circle" size={28} color="#527A3A" />
              </View>
              <Text style={styles.actionTitle}>Zlecenie zakończone</Text>
              <Text style={styles.actionText}>
                Realizacja tego zlecenia została zakończona i potwierdzona.
              </Text>
            </View>
          )}

          {job.status === "completed" && isJobParticipant && (
            <View style={styles.reviewSection}>
              <Pressable
                style={styles.reviewButton}
                onPress={() =>
                  router.push({
                    pathname: "/job/review/[id]",
                    params: { id: job._id },
                  })
                }
              >
                <View style={styles.reviewIcon}>
                  <Ionicons
                    name={hasReviewed ? "star" : "star-outline"}
                    size={23}
                    color="#A97816"
                  />
                </View>

                <View style={styles.reviewButtonContent}>
                  <Text style={styles.reviewButtonTitle}>
                    {hasReviewed ? "Zobacz swoją opinię" : "Wystaw opinię"}
                  </Text>
                  <Text style={styles.reviewButtonSubtitle}>
                    {hasReviewed
                      ? "Opinia dla tego zlecenia została już wystawiona"
                      : isOwner
                        ? "Oceń współpracę z wykonawcą"
                        : "Oceń współpracę ze zleceniodawcą"}
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="#91A092" />
              </Pressable>
            </View>
          )}

          {!isOwner && (
            <View style={styles.applicationSection}>
              {hasApplied && applicationStatus === "pending" && (
                <>
                  <View style={styles.applicationMessageBox}>
                    <View style={styles.applicationStatusIcon}>
                      <Ionicons name="time-outline" size={23} color="#A97816" />
                    </View>

                    <View style={styles.applicationMessageContent}>
                      <Text style={styles.applicationPendingTitle}>
                        Zgłoszenie wysłane
                      </Text>
                      <Text style={styles.applicationMessageText}>
                        Zleceniodawca jeszcze nie podjął decyzji. Możesz
                        skontaktować się z nim przez czat.
                      </Text>
                    </View>
                  </View>

                  {applicationId && (
                    <Pressable
                      style={styles.chatButton}
                      onPress={() =>
                        router.push({
                          pathname: "/job/chat/[id]",
                          params: {
                            id: job._id,
                            applicationId: applicationId,
                          },
                        })
                      }
                    >
                      <View style={styles.chatIcon}>
                        <Ionicons
                          name="chatbubble-ellipses"
                          size={23}
                          color="#183D30"
                        />
                      </View>

                      <View style={styles.chatButtonContent}>
                        <Text style={styles.chatButtonTitle}>
                          Napisz do zleceniodawcy
                        </Text>
                        <Text style={styles.chatButtonSubtitle}>
                          Otwórz rozmowę dotyczącą tego zgłoszenia
                        </Text>
                      </View>

                      <Ionicons
                        name="arrow-forward"
                        size={20}
                        color="#183D30"
                      />
                    </Pressable>
                  )}

                  <Pressable
                    style={[
                      styles.withdrawButton,
                      withdrawing && styles.buttonDisabled,
                    ]}
                    disabled={withdrawing}
                    onPress={handleWithdrawApplication}
                  >
                    <Text style={styles.withdrawButtonText}>
                      {withdrawing ? "Wycofywanie..." : "Wycofaj zgłoszenie"}
                    </Text>
                  </Pressable>
                </>
              )}

              {hasApplied &&
                applicationStatus === "accepted" &&
                !isAssignedWorker && (
                  <View style={styles.applicationMessageBox}>
                    <View style={styles.applicationStatusIcon}>
                      <Ionicons
                        name="checkmark-circle"
                        size={23}
                        color="#527A3A"
                      />
                    </View>

                    <View style={styles.applicationMessageContent}>
                      <Text style={styles.applicationAcceptedTitle}>
                        Zostałeś wybrany
                      </Text>
                      <Text style={styles.applicationMessageText}>
                        Zleceniodawca wybrał Twoje zgłoszenie.
                      </Text>
                    </View>
                  </View>
                )}

              {hasApplied && applicationStatus === "rejected" && (
                <View style={styles.applicationMessageBox}>
                  <View style={styles.applicationStatusIcon}>
                    <Ionicons
                      name="close-circle-outline"
                      size={23}
                      color="#C24141"
                    />
                  </View>

                  <View style={styles.applicationMessageContent}>
                    <Text style={styles.applicationRejectedTitle}>
                      Tym razem się nie udało
                    </Text>
                    <Text style={styles.applicationMessageText}>
                      Zleceniodawca zdecydował się na innego wykonawcę.
                    </Text>
                  </View>
                </View>
              )}

              {!hasApplied && job.status === "open" && (
                <View style={styles.applyArea}>
                  <Text style={styles.applyEyebrow}>ZAINTERESOWANY?</Text>
                  <Text style={styles.applyTitle}>
                    To może być coś dla Ciebie.
                  </Text>

                  <Pressable
                    style={[
                      styles.applyButton,
                      applying && styles.buttonDisabled,
                    ]}
                    onPress={handleApply}
                    disabled={applying}
                  >
                    <Text style={styles.applyButtonText}>
                      {applying ? "Wysyłanie..." : "Zgłoś się do zlecenia"}
                    </Text>
                    <Ionicons name="arrow-forward" size={20} color="#183D30" />
                  </Pressable>
                </View>
              )}
            </View>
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
  },
  errorText: {
    color: "#183D30",
    fontSize: 15,
    fontWeight: "700",
  },
  scrollContent: {
    paddingBottom: 45,
  },

  heroWrapper: {
    position: "relative",
    marginBottom: 20,
  },
  heroImage: {
    height: 500,
    width: "100%",
    justifyContent: "space-between",
    overflow: "visible",
    backgroundColor: "#F5F7F0",
  },
  heroImageStyle: {
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  heroShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(8, 29, 21, 0.37)",
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  heroFallback: {
    backgroundColor: "#183D30",
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: "hidden",
  },
  heroFallbackPattern: {
    position: "absolute",
    right: -28,
    top: 95,
    transform: [{ rotate: "-18deg" }],
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    zIndex: 10,
  },
  heroNavButton: {
    width: 45,
    height: 45,
    borderRadius: 16,
    backgroundColor: "rgba(13, 39, 29, 0.48)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.23)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroBottom: {
    paddingHorizontal: 22,
    paddingBottom: 49,
  },
  heroTags: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 13,
  },
  heroCategory: {
    backgroundColor: "#C5E86C",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  heroCategoryText: {
    color: "#183D30",
    fontSize: 11,
    fontWeight: "900",
  },
  heroStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#C5E86C",
  },
  heroStatusText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "900",
    letterSpacing: -0.8,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  heroLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
  },
  heroLocationText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  floatingPrice: {
    position: "absolute",
    right: 20,
    bottom: -8,
    minWidth: 190,
    backgroundColor: "#C5E86C",
    borderRadius: 19,
    paddingHorizontal: 17,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 15,
    borderWidth: 3,
    borderColor: "#F5F7F0",
    shadowColor: "#183D30",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.17,
    shadowRadius: 12,
    elevation: 7,
  },
  priceCaption: {
    fontSize: 9,
    letterSpacing: 1.1,
    fontWeight: "900",
    color: "#527A3A",
  },
  priceValue: {
    marginTop: 1,
    fontSize: 25,
    lineHeight: 30,
    fontWeight: "900",
    color: "#183D30",
  },
  priceIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.43)",
    alignItems: "center",
    justifyContent: "center",
  },

  content: {
    paddingHorizontal: 20,
  },
  quickInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    paddingVertical: 15,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#E5EADF",
    marginBottom: 7,
  },
  quickInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  quickInfoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  quickInfoLabel: {
    fontSize: 9,
    letterSpacing: 0.8,
    fontWeight: "900",
    color: "#91A092",
  },
  quickInfoValue: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: "900",
    color: "#183D30",
  },
  quickInfoDivider: {
    width: 1,
    height: 34,
    backgroundColor: "#E8EDE3",
    marginHorizontal: 10,
  },
  section: {
    marginTop: 25,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: -0.35,
    color: "#183D30",
  },
  sectionEyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.9,
    color: "#9AA697",
    marginLeft: "auto",
  },

  imagesGallery: {
    gap: 11,
    paddingRight: 20,
  },
  jobImage: {
    width: 215,
    height: 155,
    borderRadius: 19,
    backgroundColor: "#E9EFDF",
  },

  descriptionWrap: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    paddingHorizontal: 17,
    paddingVertical: 17,
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  description: {
    fontSize: 14,
    lineHeight: 23,
    color: "#425348",
  },

  personCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  avatar: {
    width: 51,
    height: 51,
    borderRadius: 17,
    backgroundColor: "#E9EFDF",
  },
  avatarPlaceholder: {
    width: 51,
    height: 51,
    borderRadius: 17,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  personInfo: {
    flex: 1,
  },
  personName: {
    fontSize: 14,
    fontWeight: "900",
    color: "#183D30",
  },
  personCity: {
    marginTop: 4,
    fontSize: 12,
    color: "#899587",
  },
  personArrow: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: "#F0F4E9",
    alignItems: "center",
    justifyContent: "center",
  },

  chatSection: {
    marginTop: 19,
  },
  chatButton: {
    backgroundColor: "#183D30",
    borderRadius: 20,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#183D30",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.13,
    shadowRadius: 10,
    elevation: 4,
  },
  chatIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },
  chatButtonContent: {
    flex: 1,
  },
  chatButtonTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  chatButtonSubtitle: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 16,
    color: "#D0DDCE",
  },

  countBadge: {
    minWidth: 25,
    height: 25,
    paddingHorizontal: 7,
    borderRadius: 9,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#183D30",
  },
  applicationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  applicantRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  applicantAvatar: {
    width: 47,
    height: 47,
    borderRadius: 16,
    backgroundColor: "#E9EFDF",
  },
  applicantAvatarPlaceholder: {
    width: 47,
    height: 47,
    borderRadius: 16,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  applicantInfo: {
    flex: 1,
    marginLeft: 11,
  },
  applicantName: {
    fontSize: 14,
    fontWeight: "900",
    color: "#183D30",
  },
  applicantCity: {
    fontSize: 11,
    color: "#899587",
    marginTop: 3,
  },
  applicationChatButton: {
    marginTop: 13,
    backgroundColor: "#F0F4E9",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E1E9D8",
  },
  applicationChatButtonText: {
    color: "#355B32",
    fontSize: 13,
    fontWeight: "800",
  },
  selectApplicantButton: {
    marginTop: 9,
    backgroundColor: "#C5E86C",
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  selectApplicantButtonText: {
    color: "#183D30",
    fontSize: 13,
    fontWeight: "900",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  emptyIcon: {
    width: 53,
    height: 53,
    borderRadius: 18,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: "900",
    color: "#183D30",
  },
  emptyText: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 19,
    color: "#849184",
    textAlign: "center",
  },

  actionCard: {
    marginTop: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 23,
    padding: 21,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  actionIcon: {
    width: 57,
    height: 57,
    borderRadius: 19,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },
  actionEyebrow: {
    marginTop: 13,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.4,
    color: "#8B9A83",
  },
  actionTitle: {
    marginTop: 7,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "900",
    color: "#183D30",
    textAlign: "center",
  },
  actionText: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 20,
    color: "#718075",
    textAlign: "center",
  },
  primaryActionButton: {
    width: "100%",
    marginTop: 19,
    backgroundColor: "#C5E86C",
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },
  primaryActionButtonText: {
    color: "#183D30",
    fontSize: 14,
    fontWeight: "900",
  },
  cancelSection: {
    marginTop: 14,
  },
  cancelJobButton: {
    borderWidth: 1,
    borderColor: "#EBCFCB",
    backgroundColor: "#FFF8F7",
    borderRadius: 15,
    paddingVertical: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  cancelJobButtonText: {
    color: "#C24141",
    fontSize: 13,
    fontWeight: "800",
  },

  reviewSection: {
    marginTop: 19,
  },
  reviewButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F1E4B8",
  },
  reviewIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FFF7DE",
    alignItems: "center",
    justifyContent: "center",
  },
  reviewButtonContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  reviewButtonTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#183D30",
  },
  reviewButtonSubtitle: {
    marginTop: 3,
    fontSize: 11,
    lineHeight: 16,
    color: "#849184",
  },

  applicationSection: {
    marginTop: 27,
  },
  applicationMessageBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#E5EADF",
  },
  applicationStatusIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#F0F4E9",
    alignItems: "center",
    justifyContent: "center",
  },
  applicationMessageContent: {
    flex: 1,
  },
  applicationPendingTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#A97816",
  },
  applicationAcceptedTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#527A3A",
  },
  applicationRejectedTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#C24141",
  },
  applicationMessageText: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: "#718075",
  },
  applyArea: {
    backgroundColor: "#183D30",
    borderRadius: 22,
    padding: 19,
    marginTop: 3,
  },
  applyEyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.3,
    color: "#C5E86C",
  },
  applyTitle: {
    marginTop: 7,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  applyButton: {
    marginTop: 17,
    backgroundColor: "#C5E86C",
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  applyButtonText: {
    color: "#183D30",
    fontSize: 14,
    fontWeight: "900",
  },
  withdrawButton: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#EBCFCB",
    backgroundColor: "#FFF8F7",
    paddingVertical: 13,
    borderRadius: 15,
    alignItems: "center",
  },
  withdrawButtonText: {
    color: "#C24141",
    fontSize: 13,
    fontWeight: "800",
  },

  buttonDisabled: {
    opacity: 0.55,
  },
  menuWrapper: {
    position: "relative",
    zIndex: 30,
  },
  dropdownMenu: {
    position: "absolute",
    top: 52,
    right: 0,
    width: 155,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E5EADF",
    paddingVertical: 6,
    zIndex: 100,
    shadowColor: "#183D30",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 13,
    elevation: 7,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#183D30",
  },
  deleteMenuText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#DC2626",
  },
  menuDivider: {
    height: 1,
    backgroundColor: "#EEF1E9",
  },
});
