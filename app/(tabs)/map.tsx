import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { API_URL } from "../../constants/api";

const KRAKOW_REGION = {
  latitude: 50.0647,
  longitude: 19.945,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

type LocationSearchResult = {
  name: string;
  city: string;
  street: string;
  latitude: number;
  longitude: number;
  type: string;
};

type Job = {
  _id: string;
  title: string;
  city: string;
  street?: string;
  budget: number;
  latitude?: number | null;
  longitude?: number | null;
};

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);

  useFocusEffect(
    useCallback(() => {
      const fetchJobs = async () => {
        try {
          const token = await SecureStore.getItemAsync("token");

          if (!token) {
            throw new Error("Brak tokenu użytkownika.");
          }

          const response = await fetch(`${API_URL}/api/jobs`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            throw new Error("Nie udało się pobrać zleceń.");
          }

          const data: Job[] = await response.json();

          setJobs(data);
        } catch (error) {
          console.error("Get map jobs error:", error);
        }
      };

      fetchJobs();
    }, []),
  );

  // WYSZUKIWANIE MIEJSCOWOŚCI
  const handleSearch = async () => {
    const query = search.trim();

    if (!query) {
      return;
    }

    try {
      setSearchLoading(true);
      Keyboard.dismiss();

      const response = await fetch(
        `${API_URL}/api/location/search?q=${encodeURIComponent(query)}`,
      );

      if (!response.ok) {
        throw new Error("Nie udało się wyszukać miejscowości.");
      }

      const results: LocationSearchResult[] = await response.json();

      if (results.length === 0) {
        Alert.alert("Brak wyników", `Nie znaleziono miejscowości „${query}”.`);
        return;
      }

      const place = results[0];

      if (place.city && place.street) {
        setSearch(`${place.city}, ${place.street}`);
      } else if (place.city) {
        setSearch(place.city);
      } else {
        setSearch(place.name);
      }

      mapRef.current?.animateToRegion(
        {
          latitude: place.latitude,
          longitude: place.longitude,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        },
        600,
      );
    } catch (error) {
      console.error("Location search error:", error);

      Alert.alert(
        "Błąd wyszukiwania",
        "Nie udało się wyszukać miejscowości. Spróbuj ponownie.",
      );
    } finally {
      setSearchLoading(false);
    }
  };

  // AKTUALNA LOKALIZACJA
  const handleMyLocation = async () => {
    try {
      setLocationLoading(true);
      Keyboard.dismiss();

      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Brak dostępu do lokalizacji",
          "Aby pokazać Twoją pozycję na mapie, zezwól aplikacji na dostęp do lokalizacji.",
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;

      mapRef.current?.animateToRegion(
        {
          latitude,
          longitude,
          latitudeDelta: 0.03,
          longitudeDelta: 0.03,
        },
        600,
      );
    } catch (error) {
      console.error("Location error:", error);

      Alert.alert(
        "Błąd lokalizacji",
        "Nie udało się pobrać Twojej lokalizacji.",
      );
    } finally {
      setLocationLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* MAPA */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={KRAKOW_REGION}
        showsCompass={false}
        showsScale={false}
        showsUserLocation
        toolbarEnabled={false}
        onPress={() => Keyboard.dismiss()}
      >
        {jobs
          .filter(
            (job) =>
              typeof job.latitude === "number" &&
              typeof job.longitude === "number",
          )
          .map((job) => (
            <Marker
              key={job._id}
              coordinate={{
                latitude: job.latitude!,
                longitude: job.longitude!,
              }}
              title={job.title}
              description={`${job.budget} zł • ${job.city}${
                job.street ? `, ${job.street}` : ""
              }`}
              onCalloutPress={() => router.push(`/job/${job._id}`)}
            >
              <View style={styles.marker}>
                <Ionicons name="briefcase" size={18} color="#C5E86C" />
              </View>
            </Marker>
          ))}
      </MapView>

      {/* GÓRNY PANEL */}
      <View
        style={[
          styles.topContainer,
          {
            top: insets.top + 8,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Mapa zleceń</Text>

            <Text style={styles.subtitle}>
              Zobacz zlecenia dostępne w okolicy
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="map-outline" size={22} color="#183D30" />
          </View>
        </View>

        {/* WYSZUKIWARKA */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#718071" />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Szukaj miejscowości..."
            placeholderTextColor="#A0AA9B"
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            editable={!searchLoading}
          />

          {searchLoading ? (
            <ActivityIndicator size="small" color="#789B38" />
          ) : search.length > 0 ? (
            <Pressable
              onPress={() => {
                setSearch("");
                Keyboard.dismiss();
              }}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={20} color="#89958B" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* INFORMACJA NA DOLE */}
      <View
        style={[
          styles.resultsBadge,
          {
            bottom: insets.bottom + 14,
          },
        ]}
      >
        <Ionicons name="location" size={16} color="#52752F" />

        <Text style={styles.resultsText}>Zlecenia w tej okolicy</Text>
      </View>

      {/* PRZYCISK MOJEJ LOKALIZACJI */}
      <Pressable
        style={[
          styles.locationButton,
          {
            bottom: insets.bottom + 12,
          },
          locationLoading && styles.locationButtonDisabled,
        ]}
        onPress={handleMyLocation}
        disabled={locationLoading}
      >
        {locationLoading ? (
          <ActivityIndicator size="small" color="#183D30" />
        ) : (
          <Ionicons name="locate" size={23} color="#183D30" />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },

  map: {
    flex: 1,
  },

  topContainer: {
    position: "absolute",
    left: 16,
    right: 16,
  },

  header: {
    backgroundColor: "rgba(255,255,255,0.97)",
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5EADF",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 5,
  },

  headerText: {
    flex: 1,
    paddingRight: 12,
  },

  title: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.7,
    color: "#183D30",
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#788579",
    fontWeight: "500",
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  searchBox: {
    height: 56,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    marginTop: 11,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#E4EADD",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.06,
    shadowRadius: 9,
    elevation: 4,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#183D30",
    fontWeight: "500",
  },

  marker: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#183D30",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#C5E86C",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 5,
  },

  resultsBadge: {
    position: "absolute",
    left: 16,
    height: 48,
    paddingHorizontal: 15,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5EADF",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },

  resultsText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#183D30",
  },

  locationButton: {
    position: "absolute",
    right: 16,
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EADF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },

  locationButtonDisabled: {
    opacity: 0.7,
  },
});
