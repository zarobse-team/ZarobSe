import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { API_URL } from "../../constants/api";

type JobStatus =
  | "open"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

type Job = {
  _id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  budget: number;
  status: JobStatus;
  createdAt: string;
};

type ApplicationStatus = "pending" | "accepted" | "rejected";

type Application = {
  _id: string;
  status: ApplicationStatus;
  createdAt: string;
  job: {
    _id: string;
    title: string;
    description: string;
    category: string;
    city: string;
    budget: number;
    status: JobStatus;
    author: {
      _id: string;
      firstName: string;
      lastName: string;
      avatar?: string;
      city?: string;
    };
  };
};

type ActiveTab = "posted" | "applied";
type JobFilter = JobStatus | "all";
type ApplicationFilter = ApplicationStatus | "all";

const jobStatusLabels: Record<JobStatus, string> = {
  open: "Oczekuje na wykonawcę",
  assigned: "Wykonawca wybrany",
  in_progress: "W realizacji",
  completed: "Zakończone",
  cancelled: "Anulowane",
};

const applicationStatusLabels: Record<ApplicationStatus, string> = {
  pending: "Oczekuje na decyzję",
  accepted: "Wybrano Ciebie",
  rejected: "Nie wybrano",
};

const getJobStatusColors = (status: JobStatus) => {
  switch (status) {
    case "open":
      return {
        backgroundColor: "#F0F4E9",
        textColor: "#66823D",
        icon: "hourglass-outline" as const,
        accent: "#A7C56A",
      };
    case "assigned":
      return {
        backgroundColor: "#EAF1E5",
        textColor: "#355B43",
        icon: "person-outline" as const,
        accent: "#789B58",
      };
    case "in_progress":
      return {
        backgroundColor: "#FFF3DF",
        textColor: "#A66A22",
        icon: "construct-outline" as const,
        accent: "#E5AD58",
      };
    case "completed":
      return {
        backgroundColor: "#E7F3E9",
        textColor: "#327247",
        icon: "checkmark-circle-outline" as const,
        accent: "#69A878",
      };
    case "cancelled":
      return {
        backgroundColor: "#FBECE9",
        textColor: "#B65C4C",
        icon: "close-circle-outline" as const,
        accent: "#D88B7D",
      };
    default:
      return {
        backgroundColor: "#F0F2ED",
        textColor: "#718071",
        icon: "ellipse-outline" as const,
        accent: "#A0AA9B",
      };
  }
};

const getApplicationStatusColors = (status: ApplicationStatus) => {
  switch (status) {
    case "pending":
      return {
        backgroundColor: "#FFF3DF",
        textColor: "#A66A22",
        icon: "time-outline" as const,
      };
    case "accepted":
      return {
        backgroundColor: "#E7F3E9",
        textColor: "#327247",
        icon: "checkmark-circle-outline" as const,
      };
    case "rejected":
      return {
        backgroundColor: "#FBECE9",
        textColor: "#B65C4C",
        icon: "close-circle-outline" as const,
      };
    default:
      return {
        backgroundColor: "#F0F2ED",
        textColor: "#718071",
        icon: "ellipse-outline" as const,
      };
  }
};

const formatDate = (date: string) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function MyJobsScreen() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("posted");

  const [jobFilter, setJobFilter] = useState<JobFilter>("all");
  const [applicationFilter, setApplicationFilter] =
    useState<ApplicationFilter>("all");

  const fetchMyJobs = async () => {
    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const [jobsResponse, applicationsResponse] = await Promise.all([
        fetch(`${API_URL}/api/jobs/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/jobs/applications/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const jobsData = await jobsResponse.json();
      const applicationsData = await applicationsResponse.json();

      if (!jobsResponse.ok) {
        Alert.alert(
          "Błąd",
          jobsData.message || "Nie udało się pobrać Twoich zleceń.",
        );
        return;
      }

      if (!applicationsResponse.ok) {
        Alert.alert(
          "Błąd",
          applicationsData.message || "Nie udało się pobrać Twoich zgłoszeń.",
        );
        return;
      }

      setJobs(jobsData);
      setApplications(applicationsData);
    } catch (error) {
      console.error("My jobs fetch error:", error);
      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMyJobs();
    }, []),
  );

  const openJobDetails = (jobId: string) => {
    router.push({
      pathname: "/job/[id]",
      params: { id: jobId },
    });
  };

  const openJobChat = (jobId: string, applicationId?: string) => {
    router.push({
      pathname: "/job/chat/[id]",
      params: {
        id: jobId,
        ...(applicationId ? { applicationId } : {}),
      },
    });
  };

  // STATYSTYKI ZLECEŃ

  const activeJobsCount = jobs.filter(
    (job) => job.status === "assigned" || job.status === "in_progress",
  ).length;

  const openJobsCount = jobs.filter((job) => job.status === "open").length;

  const inProgressJobsCount = jobs.filter(
    (job) => job.status === "in_progress",
  ).length;

  const completedJobsCount = jobs.filter(
    (job) => job.status === "completed",
  ).length;

  // STATYSTYKI ZGŁOSZEŃ

  const pendingApplicationsCount = applications.filter(
    (application) => application.status === "pending",
  ).length;

  const acceptedApplicationsCount = applications.filter(
    (application) => application.status === "accepted",
  ).length;

  const rejectedApplicationsCount = applications.filter(
    (application) => application.status === "rejected",
  ).length;

  // FILTROWANIE

  const filteredJobs =
    jobFilter === "all" ? jobs : jobs.filter((job) => job.status === jobFilter);

  const filteredApplications =
    applicationFilter === "all"
      ? applications
      : applications.filter(
          (application) => application.status === applicationFilter,
        );

  const toggleJobFilter = (filter: JobFilter) => {
    setJobFilter((current) => (current === filter ? "all" : filter));
  };

  const toggleApplicationFilter = (filter: ApplicationFilter) => {
    setApplicationFilter((current) => (current === filter ? "all" : filter));
  };

  // KAFEL STATYSTYKI

  const renderStatCard = (
    icon: ComponentProps<typeof Ionicons>["name"],
    number: number,
    label: string,
    selected: boolean,
    onPress: () => void,
  ) => (
    <Pressable
      onPress={onPress}
      style={[styles.statsSmallCard, selected && styles.statsSmallCardActive]}
    >
      <View
        style={[styles.statsSmallIcon, selected && styles.statsSmallIconActive]}
      >
        <Ionicons name={icon} size={17} color="#183D30" />
      </View>

      <Text
        style={[
          styles.statsSmallNumber,
          selected && styles.statsSmallTextActive,
        ]}
      >
        {number}
      </Text>

      <Text
        style={[
          styles.statsSmallLabel,
          selected && styles.statsSmallTextActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  // STATYSTYKI I FILTRY

  const renderStats = () => {
    if (activeTab === "posted") {
      return (
        <View style={styles.statsContainer}>
          <View style={styles.statsMainCard}>
            <View style={styles.statsMainTop}>
              <View>
                <Text style={styles.statsMainLabel}>AKTYWNE ZLECENIA</Text>
                <Text style={styles.statsMainNumber}>{activeJobsCount}</Text>
              </View>

              <View style={styles.statsMainIcon}>
                <Ionicons name="briefcase" size={21} color="#C5E86C" />
              </View>
            </View>

            <Text style={styles.statsMainDescription}>
              Zlecenia, które mają już przypisanego wykonawcę lub są
              realizowane.
            </Text>
          </View>

          <View style={styles.statsSmallRow}>
            {renderStatCard(
              "time-outline",
              openJobsCount,
              "Otwarte",
              jobFilter === "open",
              () => toggleJobFilter("open"),
            )}

            {renderStatCard(
              "construct-outline",
              inProgressJobsCount,
              "W realizacji",
              jobFilter === "in_progress",
              () => toggleJobFilter("in_progress"),
            )}

            {renderStatCard(
              "checkmark-done-outline",
              completedJobsCount,
              "Zakończone",
              jobFilter === "completed",
              () => toggleJobFilter("completed"),
            )}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statsMainCard}>
          <View style={styles.statsMainTop}>
            <View>
              <Text style={styles.statsMainLabel}>WSZYSTKIE ZGŁOSZENIA</Text>
              <Text style={styles.statsMainNumber}>{applications.length}</Text>
            </View>

            <View style={styles.statsMainIcon}>
              <Ionicons name="paper-plane" size={21} color="#C5E86C" />
            </View>
          </View>

          <Text style={styles.statsMainDescription}>
            Wszystkie zlecenia, do których wysłałeś swoje zgłoszenie.
          </Text>
        </View>

        <View style={styles.statsSmallRow}>
          {renderStatCard(
            "time-outline",
            pendingApplicationsCount,
            "Oczekujące",
            applicationFilter === "pending",
            () => toggleApplicationFilter("pending"),
          )}

          {renderStatCard(
            "checkmark-circle-outline",
            acceptedApplicationsCount,
            "Zaakceptowane",
            applicationFilter === "accepted",
            () => toggleApplicationFilter("accepted"),
          )}

          {renderStatCard(
            "close-circle-outline",
            rejectedApplicationsCount,
            "Odrzucone",
            applicationFilter === "rejected",
            () => toggleApplicationFilter("rejected"),
          )}
        </View>
      </View>
    );
  };

  // KARTA WYSTAWIONEGO ZLECENIA

  const renderJobCard = (job: Job) => {
    const status = getJobStatusColors(job.status);
    const isActive = job.status === "assigned" || job.status === "in_progress";
    const dateLabel = formatDate(job.createdAt);

    return (
      <View key={job._id} style={styles.jobCard}>
        <View style={[styles.cardAccent, { backgroundColor: status.accent }]} />

        <View style={styles.cardContent}>
          <View style={styles.cardTopRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText} numberOfLines={1}>
                {job.category}
              </Text>
            </View>

            <Text style={styles.price}>{job.budget} zł</Text>
          </View>

          <Pressable
            onPress={() => openJobDetails(job._id)}
            style={styles.cardMainPressable}
          >
            <Text style={styles.jobTitle} numberOfLines={2}>
              {job.title}
            </Text>

            <Text style={styles.description} numberOfLines={2}>
              {job.description}
            </Text>

            <View style={styles.metadataRow}>
              <View style={styles.metadataItem}>
                <Ionicons name="location-outline" size={15} color="#829083" />
                <Text style={styles.metadataText} numberOfLines={1}>
                  {job.city}
                </Text>
              </View>

              {dateLabel ? (
                <View style={styles.metadataItem}>
                  <Ionicons name="calendar-outline" size={14} color="#829083" />
                  <Text style={styles.metadataText}>{dateLabel}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>

          <View style={styles.cardDivider} />

          <View style={styles.cardFooter}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: status.backgroundColor },
              ]}
            >
              <Ionicons name={status.icon} size={14} color={status.textColor} />
              <Text style={[styles.statusText, { color: status.textColor }]}>
                {jobStatusLabels[job.status]}
              </Text>
            </View>

            <Pressable
              onPress={() => openJobDetails(job._id)}
              hitSlop={8}
              style={styles.detailsLink}
            >
              <Text style={styles.detailsText}>Szczegóły</Text>
              <Ionicons name="chevron-forward" size={15} color="#52752F" />
            </Pressable>
          </View>

          {isActive && (
            <Pressable
              style={styles.chatButton}
              onPress={() => openJobChat(job._id)}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={19}
                color="#FFFFFF"
              />
              <Text style={styles.chatButtonText}>Otwórz czat</Text>
              <View style={styles.chatButtonArrow}>
                <Ionicons name="arrow-forward" size={16} color="#183D30" />
              </View>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  // KARTA ZGŁOSZENIA

  const renderApplicationCard = (application: Application) => {
    const job = application.job;
    const applicationStatus = getApplicationStatusColors(application.status);
    const jobStatus = getJobStatusColors(job.status);
    const dateLabel = formatDate(application.createdAt);

    const handleOpenApplicationChat = () => {
      if (application.status === "accepted") {
        openJobChat(job._id);
      } else {
        openJobChat(job._id, application._id);
      }
    };

    return (
      <View key={application._id} style={styles.jobCard}>
        <View
          style={[
            styles.cardAccent,
            { backgroundColor: applicationStatus.textColor },
          ]}
        />

        <View style={styles.cardContent}>
          <View style={styles.cardTopRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText} numberOfLines={1}>
                {job.category}
              </Text>
            </View>

            <Text style={styles.price}>{job.budget} zł</Text>
          </View>

          <Pressable
            onPress={() => openJobDetails(job._id)}
            style={styles.cardMainPressable}
          >
            <Text style={styles.jobTitle} numberOfLines={2}>
              {job.title}
            </Text>

            <Text style={styles.description} numberOfLines={2}>
              {job.description}
            </Text>

            <View style={styles.metadataRow}>
              <View style={styles.metadataItem}>
                <Ionicons name="location-outline" size={15} color="#829083" />
                <Text style={styles.metadataText} numberOfLines={1}>
                  {job.city}
                </Text>
              </View>

              {dateLabel ? (
                <View style={styles.metadataItem}>
                  <Ionicons name="calendar-outline" size={14} color="#829083" />
                  <Text style={styles.metadataText}>{dateLabel}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>

          <View style={styles.cardDivider} />

          <View style={styles.applicationStatuses}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: applicationStatus.backgroundColor,
                },
              ]}
            >
              <Ionicons
                name={applicationStatus.icon}
                size={14}
                color={applicationStatus.textColor}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: applicationStatus.textColor },
                ]}
              >
                {applicationStatusLabels[application.status]}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: jobStatus.backgroundColor },
              ]}
            >
              <Ionicons
                name={jobStatus.icon}
                size={14}
                color={jobStatus.textColor}
              />
              <Text style={[styles.statusText, { color: jobStatus.textColor }]}>
                {jobStatusLabels[job.status]}
              </Text>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <Pressable
              onPress={() => openJobDetails(job._id)}
              hitSlop={8}
              style={styles.detailsLink}
            >
              <Text style={styles.detailsText}>Szczegóły zlecenia</Text>
              <Ionicons name="chevron-forward" size={15} color="#52752F" />
            </Pressable>
          </View>

          <Pressable
            style={[
              styles.chatButton,
              application.status === "rejected" && styles.secondaryChatButton,
            ]}
            onPress={handleOpenApplicationChat}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={19}
              color={application.status === "rejected" ? "#355B43" : "#FFFFFF"}
            />

            <Text
              style={[
                styles.chatButtonText,
                application.status === "rejected" &&
                  styles.secondaryChatButtonText,
              ]}
            >
              {application.status === "pending"
                ? "Otwórz rozmowę z właścicielem"
                : application.status === "accepted"
                  ? "Otwórz główny czat"
                  : "Zobacz historię rozmowy"}
            </Text>

            <View
              style={[
                styles.chatButtonArrow,
                application.status === "rejected" &&
                  styles.secondaryChatButtonArrow,
              ]}
            >
              <Ionicons name="arrow-forward" size={16} color="#183D30" />
            </View>
          </Pressable>
        </View>
      </View>
    );
  };

  // EKRAN ŁADOWANIA

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#52752F" />
        <Text style={styles.loadingText}>Ładowanie Twoich zleceń...</Text>
      </View>
    );
  }

  // GŁÓWNY EKRAN

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerIcon}>
              <Ionicons name="briefcase" size={23} color="#183D30" />
            </View>

            <Pressable style={styles.refreshButton} onPress={fetchMyJobs}>
              <Ionicons name="refresh-outline" size={19} color="#355B43" />
            </Pressable>
          </View>

          <Text style={styles.eyebrow}>TWOJA PRZESTRZEŃ</Text>
          <Text style={styles.title}>Moje zlecenia</Text>
          <Text style={styles.subtitle}>
            Zarządzaj zadaniami, zgłoszeniami i rozmowami w jednym miejscu.
          </Text>
        </View>

        {renderStats()}

        {/* ZAKŁADKI */}

        <View style={styles.tabsHeader}>
          <Text style={styles.sectionTitle}>Twoja aktywność</Text>
          <Text style={styles.sectionHint}>Wybierz, co chcesz zobaczyć</Text>
        </View>

        <View style={styles.tabs}>
          <Pressable
            style={[
              styles.tabButton,
              activeTab === "posted" && styles.activeTabButton,
            ]}
            onPress={() => setActiveTab("posted")}
          >
            <Ionicons
              name="briefcase-outline"
              size={17}
              color={activeTab === "posted" ? "#FFFFFF" : "#718071"}
            />

            <Text
              style={[
                styles.tabText,
                activeTab === "posted" && styles.activeTabText,
              ]}
            >
              Wystawione
            </Text>

            <View
              style={[
                styles.tabCount,
                activeTab === "posted" && styles.activeTabCount,
              ]}
            >
              <Text
                style={[
                  styles.tabCountText,
                  activeTab === "posted" && styles.activeTabCountText,
                ]}
              >
                {jobs.length}
              </Text>
            </View>
          </Pressable>

          <Pressable
            style={[
              styles.tabButton,
              activeTab === "applied" && styles.activeTabButton,
            ]}
            onPress={() => setActiveTab("applied")}
          >
            <Ionicons
              name="hand-left-outline"
              size={17}
              color={activeTab === "applied" ? "#FFFFFF" : "#718071"}
            />

            <Text
              style={[
                styles.tabText,
                activeTab === "applied" && styles.activeTabText,
              ]}
            >
              Zgłoszenia
            </Text>

            <View
              style={[
                styles.tabCount,
                activeTab === "applied" && styles.activeTabCount,
              ]}
            >
              <Text
                style={[
                  styles.tabCountText,
                  activeTab === "applied" && styles.activeTabCountText,
                ]}
              >
                {applications.length}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* LISTA WYSTAWIONYCH ZLECEŃ */}

        {activeTab === "posted" ? (
          <View style={styles.listSection}>
            <View style={styles.listHeading}>
              <View>
                <Text style={styles.listTitle}>Twoje ogłoszenia</Text>

                <Text style={styles.listSubtitle}>
                  {jobFilter === "all"
                    ? jobs.length === 1
                      ? "Masz 1 wystawione zlecenie"
                      : `Masz ${jobs.length} wystawionych zleceń`
                    : `Wyniki filtrowania: ${filteredJobs.length}`}
                </Text>
              </View>

              <View style={styles.listHeadingIcon}>
                <Ionicons name="layers-outline" size={19} color="#52752F" />
              </View>
            </View>

            {filteredJobs.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="briefcase-outline"
                    size={34}
                    color="#789B58"
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  {jobs.length === 0
                    ? "Jeszcze nic tu nie ma"
                    : "Brak zleceń w tej kategorii"}
                </Text>

                <Text style={styles.emptyText}>
                  {jobs.length === 0
                    ? "Dodaj pierwsze zlecenie i znajdź osobę, która pomoże Ci je wykonać."
                    : "Nie masz obecnie zleceń o wybranym statusie. Wybierz inny kafelek lub ponownie kliknij aktywny filtr."}
                </Text>

                {jobs.length === 0 ? (
                  <Pressable
                    style={styles.emptyButton}
                    onPress={() => router.push("/(tabs)/post")}
                  >
                    <Ionicons name="add" size={19} color="#183D30" />
                    <Text style={styles.emptyButtonText}>Dodaj zlecenie</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.emptyButton}
                    onPress={() => setJobFilter("all")}
                  >
                    <Ionicons name="filter-outline" size={18} color="#183D30" />
                    <Text style={styles.emptyButtonText}>Wyczyść filtr</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={styles.cardsList}>
                {filteredJobs.map(renderJobCard)}
              </View>
            )}
          </View>
        ) : (
          /* LISTA ZGŁOSZEŃ */

          <View style={styles.listSection}>
            <View style={styles.listHeading}>
              <View>
                <Text style={styles.listTitle}>Twoje zgłoszenia</Text>

                <Text style={styles.listSubtitle}>
                  {applicationFilter === "all"
                    ? "Rozmowy i statusy zleceń, do których aplikujesz"
                    : `Wyniki filtrowania: ${filteredApplications.length}`}
                </Text>
              </View>

              <View style={styles.listHeadingIcon}>
                <Ionicons
                  name="paper-plane-outline"
                  size={19}
                  color="#52752F"
                />
              </View>
            </View>

            {filteredApplications.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="search-outline" size={34} color="#789B58" />
                </View>

                <Text style={styles.emptyTitle}>
                  {applications.length === 0
                    ? "Nie masz jeszcze zgłoszeń"
                    : "Brak zgłoszeń w tej kategorii"}
                </Text>

                <Text style={styles.emptyText}>
                  {applications.length === 0
                    ? "Znajdź zlecenie, które Cię interesuje, i wyślij swoją aplikację."
                    : "Nie masz obecnie zgłoszeń o wybranym statusie. Wybierz inny kafelek lub ponownie kliknij aktywny filtr."}
                </Text>

                {applications.length === 0 ? (
                  <Pressable
                    style={styles.emptyButton}
                    onPress={() => router.push("/(tabs)")}
                  >
                    <Ionicons name="search" size={18} color="#183D30" />
                    <Text style={styles.emptyButtonText}>
                      Przeglądaj zlecenia
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.emptyButton}
                    onPress={() => setApplicationFilter("all")}
                  >
                    <Ionicons name="filter-outline" size={18} color="#183D30" />
                    <Text style={styles.emptyButtonText}>Wyczyść filtr</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={styles.cardsList}>
                {filteredApplications.map(renderApplicationCard)}
              </View>
            )}
          </View>
        )}

        <View style={styles.bottomNote}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color="#8A9789"
          />
          <Text style={styles.bottomNoteText}>
            Wybierz szczegóły, aby zarządzać zleceniem. Aktywne rozmowy
            otworzysz bezpośrednio z karty.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 35,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7F0",
  },

  loadingText: {
    marginTop: 13,
    fontSize: 13,
    color: "#718071",
    fontWeight: "600",
  },

  header: {
    marginBottom: 12,
  },

  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },

  headerIcon: {
    width: 47,
    height: 47,
    borderRadius: 16,
    backgroundColor: "#E4EDDA",
    alignItems: "center",
    justifyContent: "center",
  },

  refreshButton: {
    width: 41,
    height: 41,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
    alignItems: "center",
    justifyContent: "center",
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
    color: "#789B38",
    marginBottom: 6,
  },

  title: {
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.8,
    color: "#183D30",
  },

  subtitle: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 20,
    color: "#788579",
    fontWeight: "500",
  },

  statsContainer: {
    marginBottom: 14,
    gap: 7,
  },

  statsMainCard: {
    backgroundColor: "#183D30",
    borderRadius: 17,
    padding: 12,
  },

  statsMainTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  statsMainLabel: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.4,
    color: "#B9C9B5",
  },

  statsMainNumber: {
    marginTop: 2,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  statsMainIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(197,232,108,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },

  statsMainDescription: {
    marginTop: 5,
    fontSize: 10,
    lineHeight: 14,
    color: "#D0DDCB",
  },

  statsSmallRow: {
    flexDirection: "row",
    gap: 7,
  },

  statsSmallCard: {
    flex: 1,
    minHeight: 76,
    borderRadius: 14,
    padding: 9,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
  },

  // AKTYWNY KAFEL - LIMONKOWY

  statsSmallCardActive: {
    backgroundColor: "#C5E86C",
    borderColor: "#A9D34D",
  },

  statsSmallIcon: {
    width: 25,
    height: 25,
    borderRadius: 8,
    backgroundColor: "#EFF4E8",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 3,
  },

  statsSmallIconActive: {
    backgroundColor: "rgba(255,255,255,0.45)",
  },

  statsSmallNumber: {
    fontSize: 18,
    fontWeight: "900",
    color: "#183D30",
  },

  statsSmallLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: "700",
    color: "#829083",
  },

  statsSmallTextActive: {
    color: "#183D30",
  },

  tabsHeader: {
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#183D30",
  },

  sectionHint: {
    marginTop: 4,
    fontSize: 12,
    color: "#89958B",
  },

  tabs: {
    flexDirection: "row",
    backgroundColor: "#E7EDE1",
    borderRadius: 14,
    padding: 3,
    marginBottom: 14,
    gap: 3,
  },

  tabButton: {
    flex: 1,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingHorizontal: 5,
  },

  activeTabButton: {
    backgroundColor: "#183D30",
  },

  tabText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#718071",
  },

  activeTabText: {
    color: "#FFFFFF",
  },

  tabCount: {
    minWidth: 21,
    height: 21,
    paddingHorizontal: 5,
    borderRadius: 8,
    backgroundColor: "#D8E2D1",
    alignItems: "center",
    justifyContent: "center",
  },

  activeTabCount: {
    backgroundColor: "rgba(255,255,255,0.17)",
  },

  tabCountText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#526157",
  },

  activeTabCountText: {
    color: "#FFFFFF",
  },

  listSection: {
    marginBottom: 8,
  },

  listHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  listTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#183D30",
  },

  listSubtitle: {
    marginTop: 4,
    fontSize: 11,
    color: "#89958B",
  },

  listHeadingIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  cardsList: {
    gap: 13,
  },

  jobCard: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EADF",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },

  cardAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: 4,
  },

  cardContent: {
    padding: 16,
    paddingLeft: 18,
  },

  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  categoryBadge: {
    maxWidth: "70%",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: "#EFF4E8",
  },

  categoryText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#52752F",
    letterSpacing: 0.3,
  },

  price: {
    fontSize: 17,
    fontWeight: "900",
    color: "#183D30",
  },

  cardMainPressable: {
    paddingTop: 12,
  },

  jobTitle: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: "900",
    letterSpacing: -0.3,
    color: "#183D30",
  },

  description: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    color: "#788579",
  },

  metadataRow: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 13,
  },

  metadataItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "100%",
  },

  metadataText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#829083",
  },

  cardDivider: {
    height: 1,
    backgroundColor: "#EDF0E9",
    marginTop: 14,
    marginBottom: 12,
  },

  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 9,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },

  detailsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingVertical: 5,
  },

  detailsText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#52752F",
  },

  chatButton: {
    minHeight: 48,
    marginTop: 13,
    paddingLeft: 13,
    paddingRight: 7,
    borderRadius: 13,
    backgroundColor: "#183D30",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  chatButtonText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  chatButtonArrow: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryChatButton: {
    backgroundColor: "#E9EFDF",
  },

  secondaryChatButtonText: {
    color: "#355B43",
  },

  secondaryChatButtonArrow: {
    backgroundColor: "#D7E6C2",
  },

  applicationStatuses: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 13,
  },

  emptyContainer: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
    borderRadius: 21,
    paddingHorizontal: 23,
    paddingVertical: 30,
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#183D30",
    textAlign: "center",
  },

  emptyText: {
    marginTop: 7,
    fontSize: 12,
    lineHeight: 19,
    color: "#829083",
    textAlign: "center",
  },

  emptyButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 13,
    backgroundColor: "#C5E86C",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 18,
  },

  emptyButtonText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#183D30",
  },

  bottomNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
    marginTop: 18,
    paddingHorizontal: 3,
  },

  bottomNoteText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 16,
    color: "#89958B",
  },
});
