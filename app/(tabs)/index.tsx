import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { API_URL } from "../../constants/api";
import { JOB_CATEGORIES } from "../../constants/categories";

type Job = {
  _id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  budget: number;
  status: string;
  author: {
    _id: string;
    firstName: string;
    lastName: string;
    avatar: string;
    city: string;
  };
  createdAt: string;
  updatedAt: string;
};

type SortOption = "newest" | "oldest" | "priceAsc" | "priceDesc";

const sortOptions: { label: string; value: SortOption }[] = [
  { label: "Najnowsze", value: "newest" },
  { label: "Najstarsze", value: "oldest" },
  { label: "Cena: rosnąco", value: "priceAsc" },
  { label: "Cena: malejąco", value: "priceDesc" },
];

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Wszystko: "apps-outline",
  "Dom i ogród": "leaf-outline",
  Sprzątanie: "sparkles-outline",
  "Montaż i naprawy": "construct-outline",
  "Transport i przeprowadzki": "car-outline",
  "Zakupy i dostawy": "cart-outline",
  Zwierzęta: "paw-outline",
  Opieka: "heart-outline",
  "Nauka i korepetycje": "school-outline",
  "Komputery i elektronika": "laptop-outline",
  Motoryzacja: "car-sport-outline",
  "Prace fizyczne": "fitness-outline",
  "Eventy i pomoc dorywcza": "calendar-outline",
  Inne: "ellipsis-horizontal-circle-outline",
};

export default function BrowseScreen() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const [unreadCount, setUnreadCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Wszystko");

  const [filtersVisible, setFiltersVisible] = useState(false);

  const [cityFilter, setCityFilter] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");

  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const categories = ["Wszystko", ...JOB_CATEGORIES];

  const fetchUnreadCount = async () => {
    try {
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        setUnreadCount(0);
        return;
      }

      const response = await fetch(
        `${API_URL}/api/notifications/unread-count`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();

        console.error("Notifications API error:", {
          status: response.status,
          body: errorText,
        });

        throw new Error(`Nie udało się pobrać licznika (${response.status})`);
      }

      const data = await response.json();
      setUnreadCount(data.count ?? 0);
    } catch (error) {
      console.error("Notifications count error:", error);
    }
  };

  const fetchJobs = async () => {
    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        Alert.alert("Błąd", "Brak tokenu użytkownika.");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = [];
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się pobrać zleceń.");
        return;
      }

      setJobs(data);
    } catch (error) {
      console.error("Jobs fetch error:", error);

      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchJobs();
      fetchUnreadCount();
    }, []),
  );

  // Wyszukiwanie, filtrowanie i sortowanie
  const filteredJobs = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const normalizedCity = cityFilter.trim().toLowerCase();

    const min =
      minBudget.trim() === "" ? null : Number(minBudget.replace(",", "."));

    const max =
      maxBudget.trim() === "" ? null : Number(maxBudget.replace(",", "."));

    const filtered = jobs.filter((job) => {
      const title = job.title?.toLowerCase() ?? "";
      const description = job.description?.toLowerCase() ?? "";
      const city = job.city?.toLowerCase() ?? "";

      const matchesSearch =
        normalizedQuery.length === 0 ||
        title.includes(normalizedQuery) ||
        description.includes(normalizedQuery) ||
        city.includes(normalizedQuery);

      const matchesCategory =
        selectedCategory === "Wszystko" || job.category === selectedCategory;

      const matchesCity =
        normalizedCity.length === 0 || city.includes(normalizedCity);

      const matchesMinBudget =
        min === null || Number.isNaN(min) || job.budget >= min;

      const matchesMaxBudget =
        max === null || Number.isNaN(max) || job.budget <= max;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesCity &&
        matchesMinBudget &&
        matchesMaxBudget
      );
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

        case "priceAsc":
          return a.budget - b.budget;

        case "priceDesc":
          return b.budget - a.budget;

        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });
  }, [
    jobs,
    searchQuery,
    selectedCategory,
    cityFilter,
    minBudget,
    maxBudget,
    sortBy,
  ]);

  const advancedFiltersCount =
    (cityFilter.trim() !== "" ? 1 : 0) +
    (minBudget.trim() !== "" ? 1 : 0) +
    (maxBudget.trim() !== "" ? 1 : 0) +
    (sortBy !== "newest" ? 1 : 0);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== "Wszystko" ||
    advancedFiltersCount > 0;

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("Wszystko");
    setCityFilter("");
    setMinBudget("");
    setMaxBudget("");
    setSortBy("newest");

    Keyboard.dismiss();
  };
  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.screenContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={() => Keyboard.dismiss()}
      >
        {/* NAGŁÓWEK MARKI */}

        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.brandLockup}>
              <View style={styles.brandMark}>
                <Ionicons name="flash" size={19} color="#183D30" />
              </View>

              <Text style={styles.logo}>Zarób Se</Text>
            </View>

            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => router.push("/notifications")}
              accessibilityLabel="Otwórz powiadomienia"
            >
              <Ionicons
                name="notifications-outline"
                size={23}
                color="#183D30"
              />

              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>
              LOKALNIE · SZYBKO · PO TWOJEMU
            </Text>

            <Text style={styles.heroTitle}>
              Znajdź zlecenie.{"\n"}
              <Text style={styles.heroTitleAccent}>Zarabiaj po swojemu.</Text>
            </Text>

            <Text style={styles.subtitle}>
              Ciekawe zlecenia czekają tuż obok Ciebie.
            </Text>
          </View>
        </View>

        {/* WYSZUKIWARKA */}

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={21} color="#718071" />

            <TextInput
              placeholder="Czego szukasz?"
              placeholderTextColor="#A0AA9B"
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => Keyboard.dismiss()}
            />

            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={10}>
                <Ionicons name="close-circle" size={21} color="#89958B" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterButton,
              (filtersVisible || advancedFiltersCount > 0) &&
                styles.filterButtonActive,
            ]}
            onPress={() => {
              Keyboard.dismiss();
              setFiltersVisible((current) => !current);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="options-outline"
              size={23}
              color={
                filtersVisible || advancedFiltersCount > 0
                  ? "#183D30"
                  : "#FFFFFF"
              }
            />
            {advancedFiltersCount > 0 && (
              <View style={styles.filterCount}>
                <Text style={styles.filterCountText}>
                  {advancedFiltersCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* KATEGORIE */}

        <View style={styles.categoriesHeadingRow}>
          <Text style={styles.categoriesHeading}>Odkrywaj kategorie</Text>

          <Text style={styles.categoriesHint}>Przesuń →</Text>
        </View>

        <View style={styles.categoriesWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categories}
            keyboardShouldPersistTaps="handled"
          >
            {categories.map((category) => {
              const isActive = selectedCategory === category;
              const categoryIcon =
                CATEGORY_ICONS[category] ?? "briefcase-outline";

              return (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryTile,
                    isActive && styles.activeCategoryTile,
                  ]}
                  onPress={() => {
                    Keyboard.dismiss();
                    setSelectedCategory(category);
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.categoryIconBox,
                      isActive && styles.activeCategoryIconBox,
                    ]}
                  >
                    <Ionicons
                      name={categoryIcon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color="#183D30"
                    />
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[
                      styles.categoryText,
                      isActive && styles.activeCategoryText,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* PANEL FILTRÓW */}

        {filtersVisible && (
          <View style={styles.filtersPanel}>
            <View style={styles.filtersHeader}>
              <Text style={styles.filtersTitle}>Dopasuj zlecenia</Text>

              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setFiltersVisible(false);
                }}
              >
                <Ionicons name="close" size={22} color="#718071" />
              </TouchableOpacity>
            </View>

            {/* MIASTO */}

            <Text style={styles.filterLabel}>Miasto</Text>

            <View style={styles.filterInputWrapper}>
              <Ionicons name="location-outline" size={18} color="#89958B" />

              <TextInput
                value={cityFilter}
                onChangeText={setCityFilter}
                placeholder="np. Kraków"
                placeholderTextColor="#A0AA9B"
                style={styles.filterInput}
                returnKeyType="done"
                onSubmitEditing={() => Keyboard.dismiss()}
              />

              {cityFilter.length > 0 && (
                <TouchableOpacity onPress={() => setCityFilter("")}>
                  <Ionicons name="close-circle" size={19} color="#89958B" />
                </TouchableOpacity>
              )}
            </View>

            {/* BUDŻET */}

            <Text style={styles.filterLabel}>Budżet</Text>

            <View style={styles.budgetRow}>
              <View style={styles.budgetInputWrapper}>
                <Text style={styles.currencyText}>od</Text>

                <TextInput
                  value={minBudget}
                  onChangeText={setMinBudget}
                  placeholder="0"
                  placeholderTextColor="#A0AA9B"
                  keyboardType="numeric"
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                  style={styles.budgetInput}
                />

                <Text style={styles.currencyText}>zł</Text>
              </View>

              <View style={styles.budgetInputWrapper}>
                <Text style={styles.currencyText}>do</Text>

                <TextInput
                  value={maxBudget}
                  onChangeText={setMaxBudget}
                  placeholder="1000"
                  placeholderTextColor="#A0AA9B"
                  keyboardType="numeric"
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                  style={styles.budgetInput}
                />

                <Text style={styles.currencyText}>zł</Text>
              </View>
            </View>

            {/* SORTOWANIE */}

            <Text style={styles.filterLabel}>Sortowanie</Text>

            <View style={styles.sortOptions}>
              {sortOptions.map((option) => {
                const isActive = sortBy === option.value;

                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.sortOption,
                      isActive && styles.activeSortOption,
                    ]}
                    onPress={() => {
                      Keyboard.dismiss();
                      setSortBy(option.value);
                    }}
                  >
                    <Text
                      style={[
                        styles.sortOptionText,
                        isActive && styles.activeSortOptionText,
                      ]}
                    >
                      {option.label}
                    </Text>

                    {isActive && (
                      <Ionicons
                        name="checkmark-circle"
                        size={19}
                        color="#52752F"
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* PRZYCISKI FILTRÓW */}

            <View style={styles.filterActions}>
              <TouchableOpacity
                style={styles.resetFiltersButton}
                onPress={clearFilters}
              >
                <Text style={styles.resetFiltersText}>Wyczyść</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.showResultsButton}
                onPress={() => {
                  Keyboard.dismiss();
                  setFiltersVisible(false);
                }}
              >
                <Text style={styles.showResultsText}>
                  Pokaż wyniki ({filteredJobs.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* LICZBA WYNIKÓW PO FILTROWANIU */}

        {!filtersVisible && hasActiveFilters && !loading && (
          <View style={styles.resultsRow}>
            <Text style={styles.resultsText}>
              {filteredJobs.length === 1
                ? "1 znalezione zlecenie"
                : `${filteredJobs.length} znalezionych zleceń`}
            </Text>

            <TouchableOpacity onPress={clearFilters}>
              <Text style={styles.clearFiltersText}>Wyczyść filtry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* NAGŁÓWEK LISTY */}

        {!filtersVisible &&
          !hasActiveFilters &&
          !loading &&
          filteredJobs.length > 0 && (
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionEyebrow}>SPRAWDŹ, CO NOWEGO</Text>

                <Text style={styles.sectionTitle}>Świeże zlecenia</Text>
              </View>

              <View style={styles.jobsCountBadge}>
                <Text style={styles.jobsCountText}>{filteredJobs.length}</Text>
              </View>
            </View>
          )}

        {/* ŁADOWANIE I LISTA ZLECEŃ */}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#789B38" />
          </View>
        ) : (
          !filtersVisible && (
            <View style={styles.jobsList}>
              {/* BRAK WYNIKÓW */}

              {filteredJobs.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <View style={styles.emptyIconBox}>
                    <Ionicons
                      name={
                        hasActiveFilters
                          ? "search-outline"
                          : "briefcase-outline"
                      }
                      size={35}
                      color="#52752F"
                    />
                  </View>

                  <Text style={styles.emptyTitle}>
                    {hasActiveFilters ? "Brak wyników" : "Brak zleceń"}
                  </Text>

                  <Text style={styles.emptyText}>
                    {hasActiveFilters
                      ? "Spróbuj zmienić wyszukiwaną frazę lub wybrane filtry."
                      : "Na razie nie ma żadnych aktywnych zleceń."}
                  </Text>

                  {hasActiveFilters && (
                    <TouchableOpacity
                      style={styles.clearButton}
                      onPress={clearFilters}
                    >
                      <Text style={styles.clearButtonText}>Wyczyść filtry</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                /* LISTA ZLECEŃ */

                filteredJobs.map((job, index) => {
                  const featured = index === 0 && !hasActiveFilters;

                  return (
                    <TouchableOpacity
                      key={job._id}
                      style={[
                        styles.jobCard,
                        featured && styles.featuredJobCard,
                      ]}
                      activeOpacity={0.88}
                      onPress={() =>
                        router.push({
                          pathname: "/job/[id]",
                          params: {
                            id: job._id,
                          },
                        })
                      }
                    >
                      <View style={styles.jobTopRow}>
                        <View
                          style={[
                            styles.categoryBadge,
                            featured && styles.featuredCategoryBadge,
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryBadgeText,
                              featured && styles.featuredCategoryBadgeText,
                            ]}
                          >
                            {job.category}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.pricePill,
                            featured && styles.featuredPricePill,
                          ]}
                        >
                          <Text
                            style={[
                              styles.price,
                              featured && styles.featuredPrice,
                            ]}
                          >
                            {job.budget} zł
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[
                          styles.jobTitle,
                          featured && styles.featuredJobTitle,
                        ]}
                      >
                        {job.title}
                      </Text>

                      <Text
                        style={[
                          styles.jobDescription,
                          featured && styles.featuredJobDescription,
                        ]}
                        numberOfLines={3}
                      >
                        {job.description}
                      </Text>

                      <View style={styles.jobBottomRow}>
                        <View style={styles.locationRow}>
                          <Ionicons
                            name="location-outline"
                            size={17}
                            color={featured ? "#C5E86C" : "#718071"}
                          />

                          <Text
                            style={[
                              styles.location,
                              featured && styles.featuredLocation,
                            ]}
                          >
                            {job.city}
                          </Text>
                        </View>

                        <View style={styles.detailsLink}>
                          <Text
                            style={[
                              styles.detailsText,
                              featured && styles.featuredDetailsText,
                            ]}
                          >
                            Szczegóły
                          </Text>

                          <Ionicons
                            name="chevron-forward"
                            size={15}
                            color={featured ? "#C5E86C" : "#52752F"}
                          />
                        </View>
                      </View>

                      <View
                        style={[
                          styles.authorRow,
                          featured && styles.featuredAuthorRow,
                        ]}
                      >
                        <Ionicons
                          name="person-circle-outline"
                          size={19}
                          color={featured ? "#B8C9B7" : "#89958B"}
                        />

                        <Text
                          style={[
                            styles.authorText,
                            featured && styles.featuredAuthorText,
                          ]}
                        >
                          {job.author?.firstName} {job.author?.lastName}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )
        )}
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },

  mainScroll: {
    flex: 1,
  },

  screenContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 36,
  },

  // BRAND / HEADER
  header: {
    marginBottom: 25,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  brandLockup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  brandMark: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },

  logo: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -1.1,
    color: "#183D30",
  },

  heroCopy: {
    marginTop: 29,
  },

  heroEyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
    color: "#788579",
    marginBottom: 11,
  },

  heroTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "900",
    letterSpacing: -1.3,
    color: "#183D30",
  },

  heroTitleAccent: {
    color: "#789B38",
  },

  subtitle: {
    marginTop: 11,
    fontSize: 14,
    lineHeight: 20,
    color: "#788579",
    fontWeight: "500",
  },

  // NOTIFICATIONS
  notificationButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#E9EFDF",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },

  notificationBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#E45B4F",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#F5F7F0",
  },

  notificationBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },

  // SEARCH
  searchRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },

  searchBox: {
    flex: 1,
    height: 56,
    paddingHorizontal: 17,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1,
    borderColor: "#E4EADD",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.035,
    shadowRadius: 9,
    elevation: 1,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#183D30",
    fontWeight: "500",
  },

  filterButton: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "#183D30",
    borderWidth: 1,
    borderColor: "#183D30",
    alignItems: "center",
    justifyContent: "center",
  },

  filterButtonActive: {
    backgroundColor: "#C5E86C",
    borderColor: "#C5E86C",
  },

  filterCount: {
    position: "absolute",
    right: -4,
    top: -5,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: "#E45B4F",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#F5F7F0",
  },

  filterCountText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },

  // CATEGORY HEADING
  categoriesHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 25,
    marginBottom: 11,
  },

  categoriesHeading: {
    fontSize: 16,
    fontWeight: "900",
    color: "#183D30",
  },

  categoriesHint: {
    fontSize: 11,
    fontWeight: "700",
    color: "#89958B",
  },

  // CATEGORY TILES
  categoriesWrapper: {
    height: 98,
    marginBottom: 20,
    justifyContent: "center",
  },

  categories: {
    gap: 10,
    paddingRight: 20,
    alignItems: "center",
  },

  categoryTile: {
    width: 104,
    height: 91,
    paddingHorizontal: 9,
    paddingVertical: 10,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  activeCategoryTile: {
    backgroundColor: "#C5E86C",
    borderColor: "#C5E86C",
  },

  categoryIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#F0F3EA",
    alignItems: "center",
    justifyContent: "center",
  },

  activeCategoryIconBox: {
    backgroundColor: "rgba(255,255,255,0.55)",
  },

  categoryText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#647267",
    textAlign: "center",
  },

  activeCategoryText: {
    color: "#183D30",
    fontWeight: "900",
  },

  // FILTER PANEL
  filtersPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E5EADF",
    padding: 18,
    marginBottom: 20,
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 2,
  },

  filtersHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  filtersTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#183D30",
  },

  filterLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#355B43",
    marginBottom: 8,
    marginTop: 10,
  },

  filterInputWrapper: {
    height: 49,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5EADF",
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F8FAF5",
  },

  filterInput: {
    flex: 1,
    fontSize: 14,
    color: "#183D30",
  },

  budgetRow: {
    flexDirection: "row",
    gap: 10,
  },

  budgetInputWrapper: {
    flex: 1,
    height: 49,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5EADF",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAF5",
  },

  budgetInput: {
    flex: 1,
    textAlign: "center",
    fontSize: 14,
    color: "#183D30",
  },

  currencyText: {
    fontSize: 12,
    color: "#788579",
    fontWeight: "700",
  },

  sortOptions: {
    gap: 8,
  },

  sortOption: {
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E5EADF",
    backgroundColor: "#F8FAF5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  activeSortOption: {
    borderColor: "#B8D96B",
    backgroundColor: "#F0F6E2",
  },

  sortOptionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#647267",
  },

  activeSortOptionText: {
    color: "#183D30",
    fontWeight: "800",
  },

  filterActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },

  resetFiltersButton: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#DCE5D5",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  resetFiltersText: {
    color: "#526157",
    fontSize: 14,
    fontWeight: "700",
  },

  showResultsButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },

  showResultsText: {
    color: "#183D30",
    fontSize: 14,
    fontWeight: "900",
  },

  // SECTION HEADING
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    marginBottom: 15,
  },

  sectionEyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.6,
    color: "#8A9787",
    marginBottom: 4,
  },

  sectionTitle: {
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.7,
    color: "#183D30",
  },

  jobsCountBadge: {
    minWidth: 42,
    height: 42,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: "#E8EFD9",
    alignItems: "center",
    justifyContent: "center",
  },

  jobsCountText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#355B32",
  },

  // RESULTS
  resultsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  resultsText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#526157",
  },

  clearFiltersText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#52752F",
  },

  // LOADING
  loadingContainer: {
    minHeight: 250,
    justifyContent: "center",
    alignItems: "center",
  },

  // JOB LIST
  jobsList: {
    paddingBottom: 30,
    gap: 14,
  },

  // EMPTY STATE
  emptyContainer: {
    alignItems: "center",
    paddingTop: 55,
    paddingHorizontal: 20,
  },

  emptyIconBox: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: "#EAF0DF",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    marginTop: 17,
    fontSize: 21,
    fontWeight: "900",
    color: "#183D30",
  },

  emptyText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: "#788579",
    textAlign: "center",
  },

  clearButton: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#C5E86C",
  },

  clearButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#183D30",
  },

  // JOB CARDS
  jobCard: {
    padding: 17,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.045,
    shadowRadius: 12,
    elevation: 2,
  },

  featuredJobCard: {
    backgroundColor: "#183D30",
    borderColor: "#183D30",
    padding: 19,
    shadowOpacity: 0.13,
    shadowRadius: 16,
    elevation: 5,
  },

  jobTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  categoryBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#EDF5DC",
  },

  featuredCategoryBadge: {
    backgroundColor: "rgba(197,232,108,0.16)",
  },

  categoryBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#52752F",
  },

  featuredCategoryBadgeText: {
    color: "#D5ED9B",
  },

  pricePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 13,
    backgroundColor: "#EEF4E3",
  },

  featuredPricePill: {
    backgroundColor: "#C5E86C",
  },

  price: {
    fontSize: 17,
    fontWeight: "900",
    color: "#183D30",
    letterSpacing: -0.4,
  },

  featuredPrice: {
    color: "#183D30",
  },

  jobTitle: {
    marginTop: 15,
    fontSize: 20,
    fontWeight: "900",
    color: "#18251D",
    letterSpacing: -0.5,
  },

  featuredJobTitle: {
    color: "#FFFFFF",
    fontSize: 22,
  },

  jobDescription: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 20,
    color: "#718071",
  },

  featuredJobDescription: {
    color: "#C0CEC0",
  },

  jobBottomRow: {
    marginTop: 17,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  location: {
    fontSize: 13,
    color: "#647267",
    fontWeight: "700",
  },

  featuredLocation: {
    color: "#D1DCCF",
  },

  detailsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },

  detailsText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#52752F",
  },

  featuredDetailsText: {
    color: "#C5E86C",
  },

  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EDF0E9",
  },

  featuredAuthorRow: {
    borderTopColor: "rgba(255,255,255,0.14)",
  },

  authorText: {
    fontSize: 12,
    color: "#89958B",
    fontWeight: "600",
  },

  featuredAuthorText: {
    color: "#B8C9B7",
  },
});
