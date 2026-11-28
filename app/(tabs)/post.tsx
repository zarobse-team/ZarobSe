import { Ionicons } from "@expo/vector-icons";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { fetch as expoFetch } from "expo/fetch";
import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { API_URL } from "../../constants/api";
import { JOB_CATEGORIES, type JobCategory } from "../../constants/categories";

const MAX_IMAGES = 5;

type SelectedImage = {
  uri: string;
};

type LocationSuggestion = {
  name: string;
  city: string;
  street: string;
  latitude: number;
  longitude: number;
  type: string;
};

type StreetSuggestion = {
  name: string;
  fullName: string;
};

const CATEGORY_ICONS: Record<JobCategory, keyof typeof Ionicons.glyphMap> = {
  "Dom i ogród": "leaf-outline",
  Sprzątanie: "brush-outline",
  "Montaż i naprawy": "hammer-outline",
  "Transport i przeprowadzki": "car-outline",
  "Zakupy i dostawy": "cart-outline",
  Zwierzęta: "paw-outline",
  Opieka: "heart-outline",
  "Nauka i korepetycje": "school-outline",
  "Komputery i elektronika": "laptop-outline",
  Motoryzacja: "car-sport-outline",
  "Prace fizyczne": "construct-outline",
  "Eventy i pomoc dorywcza": "calendar-outline",
  Inne: "apps-outline",
};

const getCategoryIcon = (
  categoryName: string,
): keyof typeof Ionicons.glyphMap => {
  return CATEGORY_ICONS[categoryName as JobCategory] ?? "grid-outline";
};

type DraggableImageProps = {
  image: SelectedImage;
  index: number;
  count: number;
  onRemove: (index: number) => void;
  onReorder: (from: number, to: number) => void;
};

function DraggableImage({
  image,
  index,
  count,
  onRemove,
  onReorder,
}: DraggableImageProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const propsRef = useRef({ index, count, onReorder });

  propsRef.current = { index, count, onReorder };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 4 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gesture) => {
        translateX.setValue(gesture.dx);
      },
      onPanResponderRelease: (_, gesture) => {
        const moveBy = Math.round(gesture.dx / 120);
        const currentIndex = propsRef.current.index;
        const targetIndex = Math.max(
          0,
          Math.min(propsRef.current.count - 1, currentIndex + moveBy),
        );

        if (moveBy !== 0 && targetIndex !== currentIndex) {
          propsRef.current.onReorder(currentIndex, targetIndex);
        }

        translateX.setValue(0);
      },
      onPanResponderTerminate: () => {
        translateX.setValue(0);
      },
    }),
  ).current;

  return (
    <Animated.View
      style={[styles.imageWrapper, { transform: [{ translateX }] }]}
    >
      <Image source={{ uri: image.uri }} style={styles.previewImage} />

      {index === 0 && (
        <View style={styles.coverBadge}>
          <Ionicons name="star" size={10} color="#183D30" />
          <Text style={styles.coverBadgeText}>OKŁADKA</Text>
        </View>
      )}

      <Animated.View
        {...panResponder.panHandlers}
        style={styles.reorderImageButton}
      >
        <Ionicons name="reorder-three" size={15} color="#FFFFFF" />
      </Animated.View>

      <Pressable
        style={styles.removeImageButton}
        onPress={() => onRemove(index)}
      >
        <Ionicons name="close" size={15} color="#FFFFFF" />
      </Pressable>
    </Animated.View>
  );
}

export default function PostJobScreen() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);

  const [city, setCity] = useState("");
  const [street, setStreet] = useState("");

  const [citySuggestions, setCitySuggestions] = useState<LocationSuggestion[]>(
    [],
  );
  const [citySearchLoading, setCitySearchLoading] = useState(false);
  const [citySelected, setCitySelected] = useState(false);

  const [streetSuggestions, setStreetSuggestions] = useState<
    StreetSuggestion[]
  >([]);
  const [streetSearchLoading, setStreetSearchLoading] = useState(false);
  const [streetSelected, setStreetSelected] = useState(false);

  const [budget, setBudget] = useState("");
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [loading, setLoading] = useState(false);

  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  useEffect(() => {
    let active = true;

    if (citySelected) {
      setCitySuggestions([]);
      setCitySearchLoading(false);

      return () => {
        active = false;
      };
    }

    const query = city.trim();

    if (query.length < 3) {
      setCitySuggestions([]);
      setCitySearchLoading(false);

      return () => {
        active = false;
      };
    }

    setCitySuggestions([]);

    const timeout = setTimeout(async () => {
      try {
        setCitySearchLoading(true);

        const response = await fetch(
          `${API_URL}/api/location/cities?q=${encodeURIComponent(query)}`,
        );

        if (!response.ok) {
          throw new Error("Nie udało się pobrać podpowiedzi.");
        }

        const data: LocationSuggestion[] = await response.json();

        if (active) {
          setCitySuggestions(data);
        }
      } catch (error) {
        if (active) {
          console.error("City suggestions error:", error);
          setCitySuggestions([]);
        }
      } finally {
        if (active) {
          setCitySearchLoading(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [city, citySelected]);

  useEffect(() => {
    let active = true;

    if (!citySelected || streetSelected) {
      setStreetSuggestions([]);
      setStreetSearchLoading(false);

      return () => {
        active = false;
      };
    }

    const normalizedCity = city.trim();
    const query = street.trim();

    if (!normalizedCity || query.length < 2) {
      setStreetSuggestions([]);
      setStreetSearchLoading(false);

      return () => {
        active = false;
      };
    }

    setStreetSuggestions([]);

    const timeout = setTimeout(async () => {
      try {
        setStreetSearchLoading(true);

        const response = await fetch(
          `${API_URL}/api/location/streets?city=${encodeURIComponent(
            normalizedCity,
          )}&q=${encodeURIComponent(query)}`,
        );

        if (!response.ok) {
          throw new Error("Nie udało się pobrać podpowiedzi ulic.");
        }

        const data: StreetSuggestion[] = await response.json();

        if (active) {
          setStreetSuggestions(data);
        }
      } catch (error) {
        if (active) {
          console.error("Street suggestions error:", error);
          setStreetSuggestions([]);
        }
      } finally {
        if (active) {
          setStreetSearchLoading(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [city, street, citySelected, streetSelected]);

  const openCategoryModal = () => {
    Keyboard.dismiss();
    setCategoryOpen(true);
  };

  const closeCategoryModal = () => {
    setCategoryOpen(false);
  };

  const handleSelectCategory = (selectedCategory: string) => {
    setCategory(selectedCategory);
    setCategoryOpen(false);
  };

  const pickImages = async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert(
        "Limit zdjęć",
        `Możesz dodać maksymalnie ${MAX_IMAGES} zdjęć.`,
      );
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Brak uprawnień", "Aplikacja potrzebuje dostępu do galerii.");
      return;
    }

    const remaining = MAX_IMAGES - images.length;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });

    if (result.canceled) {
      return;
    }

    const selected = result.assets.slice(0, remaining).map((asset) => ({
      uri: asset.uri,
    }));

    setImages((current) => [...current, ...selected]);
  };

  const takePhoto = async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert(
        "Limit zdjęć",
        `Możesz dodać maksymalnie ${MAX_IMAGES} zdjęć.`,
      );
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Brak uprawnień", "Aplikacja potrzebuje dostępu do aparatu.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];

    if (!asset) {
      return;
    }

    setImages((current) => [
      ...current,
      {
        uri: asset.uri,
      },
    ]);
  };

  const removeImage = (index: number) => {
    setImages((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );
  };

  const reorderImages = (from: number, to: number) => {
    setImages((current) => {
      if (
        from < 0 ||
        to < 0 ||
        from >= current.length ||
        to >= current.length ||
        from === to
      ) {
        return current;
      }

      const reordered = [...current];
      const [movedImage] = reordered.splice(from, 1);
      reordered.splice(to, 0, movedImage);

      return reordered;
    });
  };

  const showImageSourceOptions = () => {
    Keyboard.dismiss();

    Alert.alert("Dodaj zdjęcie", "Wybierz źródło zdjęcia.", [
      {
        text: "Galeria",
        onPress: pickImages,
      },
      {
        text: "Aparat",
        onPress: takePhoto,
      },
      {
        text: "Anuluj",
        style: "cancel",
      },
    ]);
  };

  const uploadImageToCloudinary = async (imageUri: string) => {
    if (!cloudName || !uploadPreset) {
      throw new Error("Brak konfiguracji Cloudinary w pliku .env.");
    }

    const file = new File(imageUri);
    const formData = new FormData();

    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const response = await expoFetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      },
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Cloudinary upload error:", data);

      throw new Error(
        data?.error?.message || "Nie udało się przesłać zdjęcia.",
      );
    }

    if (!data.secure_url) {
      throw new Error("Cloudinary nie zwrócił adresu zdjęcia.");
    }

    return data.secure_url as string;
  };

  const uploadImages = async () => {
    if (images.length === 0) {
      return [];
    }

    const uploadedUrls: string[] = [];

    for (const image of images) {
      const url = await uploadImageToCloudinary(image.uri);
      uploadedUrls.push(url);
    }

    return uploadedUrls;
  };

  const handleCreateJob = async () => {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedCity = city.trim();
    const trimmedStreet = street.trim();

    const numericBudget = Number(budget.replace(",", "."));

    if (
      !trimmedTitle ||
      !trimmedDescription ||
      !category ||
      !trimmedCity ||
      !trimmedStreet ||
      !budget.trim()
    ) {
      Alert.alert("Błąd", "Uzupełnij wszystkie pola.");
      return;
    }

    if (trimmedTitle.length > 100) {
      Alert.alert("Błąd", "Tytuł może mieć maksymalnie 100 znaków.");
      return;
    }

    if (trimmedDescription.length > 1000) {
      Alert.alert("Błąd", "Opis może mieć maksymalnie 1000 znaków.");
      return;
    }

    if (!JOB_CATEGORIES.includes(category as JobCategory)) {
      Alert.alert("Błąd", "Wybierz poprawną kategorię.");
      return;
    }

    if (Number.isNaN(numericBudget) || numericBudget < 0) {
      Alert.alert("Błąd", "Podaj poprawny budżet.");
      return;
    }

    try {
      setLoading(true);
      Keyboard.dismiss();

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        Alert.alert("Błąd", "Musisz być zalogowany.");
        router.replace("/login");
        return;
      }

      const uploadedImages = await uploadImages();

      const response = await fetch(`${API_URL}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: trimmedTitle,
          description: trimmedDescription,
          category,
          city: trimmedCity,
          street: trimmedStreet,
          budget: numericBudget,
          images: uploadedImages,
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {
          message: "Serwer zwrócił nieprawidłową odpowiedź.",
        };
      }

      if (!response.ok) {
        console.error("Create job API error:", {
          status: response.status,
          data: data,
        });

        Alert.alert(
          "Błąd",
          `${data.message || "Nie udało się utworzyć zlecenia."} (HTTP ${response.status})`,
        );

        return;
      }

      setTitle("");
      setDescription("");
      setCategory("");
      setCategoryOpen(false);
      setCity("");
      setCitySelected(false);
      setCitySuggestions([]);
      setStreet("");
      setStreetSelected(false);
      setStreetSuggestions([]);
      setBudget("");
      setImages([]);

      Alert.alert("Gotowe", "Zlecenie zostało utworzone.", [
        {
          text: "OK",
          onPress: () => router.replace("/(tabs)"),
        },
      ]);
    } catch (error) {
      console.error("Create job error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Nie udało się utworzyć zlecenia.";

      Alert.alert("Błąd", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScrollBeginDrag={() => Keyboard.dismiss()}
        >
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="add-circle" size={23} color="#183D30" />
            </View>

            <Text style={styles.eyebrow}>NOWE OGŁOSZENIE</Text>

            <Text style={styles.title}>Dodaj zlecenie</Text>

            <Text style={styles.subtitle}>
              Opisz, czego potrzebujesz i znajdź osobę do wykonania zadania.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Tytuł zlecenia</Text>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Np. Montaż szafki"
              placeholderTextColor="#A0AA9B"
              style={styles.input}
              maxLength={100}
              returnKeyType="next"
            />
          </View>

          <View style={styles.card}>
            <View style={styles.labelRow}>
              <Text style={styles.labelNoMargin}>Opis zlecenia</Text>
              <Text style={styles.counter}>{description.length}/1000</Text>
            </View>

            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Opisz dokładnie, czego potrzebujesz"
              placeholderTextColor="#A0AA9B"
              style={styles.descriptionInput}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.card}>
            <View style={styles.photosHeader}>
              <View>
                <Text style={styles.labelNoMargin}>Zdjęcia</Text>
                <Text style={styles.photosSubtitle}>
                  Opcjonalnie, maksymalnie 5 zdjęć
                </Text>
              </View>

              <View style={styles.counterBadge}>
                <Text style={styles.counter}>{images.length}/5</Text>
              </View>
            </View>

            <View style={styles.coverHint}>
              <View style={styles.coverHintIcon}>
                <Ionicons name="image-outline" size={19} color="#183D30" />
              </View>

              <View style={styles.coverHintContent}>
                <Text style={styles.coverHintTitle}>
                  Pierwsze zdjęcie będzie okładką
                </Text>
                <Text style={styles.coverHintText}>
                  Wybierz najlepsze zdjęcie jako pierwsze — będzie widoczne na
                  głównej karcie i na górze strony zlecenia.
                </Text>
              </View>
            </View>

            {images.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.imagesRow}
              >
                {images.map((image, index) => (
                  <DraggableImage
                    key={`${image.uri}-${index}`}
                    image={image}
                    index={index}
                    count={images.length}
                    onRemove={removeImage}
                    onReorder={reorderImages}
                  />
                ))}
              </ScrollView>
            )}

            {images.length < MAX_IMAGES && (
              <Pressable
                style={styles.addPhotoButton}
                onPress={showImageSourceOptions}
              >
                <View style={styles.addPhotoIcon}>
                  <Ionicons name="camera-outline" size={22} color="#183D30" />
                </View>

                <View style={styles.addPhotoTextWrapper}>
                  <Text style={styles.addPhotoTitle}>Dodaj zdjęcia</Text>
                  <Text style={styles.addPhotoText}>
                    Wybierz z galerii lub zrób zdjęcie
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="#89958B" />
              </Pressable>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Kategoria</Text>

            <Pressable
              style={styles.categorySelector}
              onPress={openCategoryModal}
            >
              <View style={styles.categorySelectorLeft}>
                <View style={styles.categorySelectorIcon}>
                  <Ionicons
                    name={category ? getCategoryIcon(category) : "grid-outline"}
                    size={19}
                    color="#183D30"
                  />
                </View>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.categorySelectorText,
                    !category && styles.categoryPlaceholder,
                  ]}
                >
                  {category || "Wybierz kategorię"}
                </Text>
              </View>

              <Ionicons name="chevron-down" size={20} color="#718071" />
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Miejscowość</Text>

            <View style={styles.inputWithIcon}>
              <Ionicons name="location-outline" size={19} color="#718071" />

              <TextInput
                value={city}
                onChangeText={(text) => {
                  setCitySelected(false);
                  setCity(text);
                  setStreet("");
                  setStreetSelected(false);
                  setStreetSuggestions([]);
                }}
                placeholder="Np. Kraków"
                placeholderTextColor="#A0AA9B"
                style={styles.locationInput}
                maxLength={80}
                autoCorrect={false}
              />

              {citySearchLoading && (
                <ActivityIndicator size="small" color="#789B38" />
              )}
            </View>

            {citySuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {citySuggestions.map((item, index) => (
                  <Pressable
                    key={`${item.name}-${index}`}
                    style={styles.suggestionItem}
                    onPress={() => {
                      setCitySelected(true);
                      setCity(item.name);
                      setCitySuggestions([]);
                      Keyboard.dismiss();
                    }}
                  >
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color="#52752F"
                    />

                    <Text style={styles.suggestionText}>{item.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Ulica</Text>

            <View style={styles.inputWithIcon}>
              <Ionicons name="navigate-outline" size={19} color="#718071" />

              <TextInput
                value={street}
                onChangeText={(text) => {
                  setStreetSelected(false);
                  setStreet(text);
                }}
                placeholder="Np. Długa"
                placeholderTextColor="#A0AA9B"
                style={styles.locationInput}
                maxLength={100}
                autoCorrect={false}
              />

              {streetSearchLoading && (
                <ActivityIndicator size="small" color="#789B38" />
              )}
            </View>

            {streetSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {streetSuggestions.map((item, index) => (
                  <Pressable
                    key={`${item.name}-${index}`}
                    style={styles.suggestionItem}
                    onPress={() => {
                      setStreetSelected(true);
                      setStreet(item.name);
                      setStreetSuggestions([]);
                      Keyboard.dismiss();
                    }}
                  >
                    <Ionicons
                      name="navigate-outline"
                      size={18}
                      color="#52752F"
                    />

                    <Text style={styles.suggestionText}>{item.fullName}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Budżet</Text>

            <View style={styles.budgetRow}>
              <View style={styles.budgetInputWrapper}>
                <Ionicons name="cash-outline" size={20} color="#718071" />

                <TextInput
                  value={budget}
                  onChangeText={setBudget}
                  placeholder="Np. 150"
                  placeholderTextColor="#A0AA9B"
                  style={styles.budgetInput}
                  keyboardType="decimal-pad"
                />

                <Text style={styles.currency}>zł</Text>
              </View>
            </View>
          </View>

          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleCreateJob}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator color="#183D30" />
                <Text style={styles.buttonText}>Dodawanie...</Text>
              </>
            ) : (
              <>
                <Ionicons name="add-circle-outline" size={21} color="#183D30" />
                <Text style={styles.buttonText}>Dodaj zlecenie</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={categoryOpen}
        transparent
        animationType="fade"
        onRequestClose={closeCategoryModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeCategoryModal}>
          <Pressable
            style={styles.modalContent}
            onPress={(event) => event.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>Wybierz kategorię</Text>

                <Text style={styles.modalSubtitle}>
                  Wybierz kategorię najlepiej pasującą do zlecenia.
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={closeCategoryModal}
              >
                <Ionicons name="close" size={23} color="#183D30" />
              </Pressable>
            </View>

            <ScrollView
              style={styles.categoriesScroll}
              showsVerticalScrollIndicator={false}
            >
              {JOB_CATEGORIES.map((item) => {
                const isSelected = category === item;

                return (
                  <Pressable
                    key={item}
                    style={[
                      styles.categoryOption,
                      isSelected && styles.categoryOptionSelected,
                    ]}
                    onPress={() => handleSelectCategory(item)}
                  >
                    <View style={styles.categoryOptionLeft}>
                      <View
                        style={[
                          styles.categoryIcon,
                          isSelected && styles.categoryIconSelected,
                        ]}
                      >
                        <Ionicons
                          name={getCategoryIcon(item)}
                          size={18}
                          color="#183D30"
                        />
                      </View>

                      <Text
                        style={[
                          styles.categoryOptionText,
                          isSelected && styles.categoryOptionTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                    </View>

                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color="#52752F"
                      />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  header: {
    marginBottom: 22,
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
    color: "#789B38",
    marginBottom: 7,
  },

  title: {
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -1,
    color: "#183D30",
    marginBottom: 7,
  },

  subtitle: {
    fontSize: 14,
    color: "#788579",
    lineHeight: 21,
    fontWeight: "500",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#E5EADF",
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 1,
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  label: {
    fontSize: 13,
    fontWeight: "800",
    color: "#355B43",
    marginBottom: 10,
  },

  labelNoMargin: {
    fontSize: 13,
    fontWeight: "800",
    color: "#355B43",
  },

  input: {
    fontSize: 15,
    color: "#183D30",
    minHeight: 42,
    borderWidth: 1,
    borderColor: "#E5EADF",
    borderRadius: 13,
    paddingHorizontal: 13,
    backgroundColor: "#F8FAF5",
  },

  descriptionInput: {
    fontSize: 15,
    color: "#183D30",
    minHeight: 120,
    borderWidth: 1,
    borderColor: "#E5EADF",
    borderRadius: 13,
    padding: 13,
    backgroundColor: "#F8FAF5",
  },

  counter: {
    fontSize: 11,
    color: "#89958B",
    fontWeight: "700",
  },

  counterBadge: {
    minWidth: 42,
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  photosHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  photosSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#89958B",
  },

  coverHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 13,
    marginBottom: 13,
    borderRadius: 16,
    backgroundColor: "#E9EFDF",
    borderWidth: 1,
    borderColor: "#DCE7CF",
  },

  coverHintIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },

  coverHintContent: {
    flex: 1,
  },

  coverHintTitle: {
    fontSize: 12,
    fontWeight: "900",
    color: "#183D30",
  },

  coverHintText: {
    marginTop: 3,
    fontSize: 11,
    lineHeight: 16,
    color: "#718075",
  },

  imagesRow: {
    gap: 10,
    paddingBottom: 14,
  },

  imageWrapper: {
    width: 110,
    height: 110,
    position: "relative",
  },

  previewImage: {
    width: "100%",
    height: "100%",
    borderRadius: 14,
    backgroundColor: "#F0F3EA",
  },

  coverBadge: {
    position: "absolute",
    left: 6,
    bottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#C5E86C",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 8,
  },

  coverBadgeText: {
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.4,
    color: "#183D30",
  },

  reorderImageButton: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(24,61,48,0.88)",
    alignItems: "center",
    justifyContent: "center",
  },

  removeImageButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(24,61,48,0.88)",
    alignItems: "center",
    justifyContent: "center",
  },

  addPhotoButton: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: "#DCE5D5",
    borderStyle: "dashed",
    backgroundColor: "#F8FAF5",
    borderRadius: 15,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
  },

  addPhotoIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  addPhotoTextWrapper: {
    flex: 1,
    marginLeft: 12,
  },

  addPhotoTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#183D30",
  },

  addPhotoText: {
    marginTop: 3,
    fontSize: 12,
    color: "#89958B",
  },

  categorySelector: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#E5EADF",
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAF5",
  },

  categorySelectorLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 10,
  },

  categorySelectorIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  categorySelectorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#183D30",
  },

  categoryPlaceholder: {
    color: "#A0AA9B",
    fontWeight: "500",
  },

  inputWithIcon: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: "#E5EADF",
    borderRadius: 13,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#F8FAF5",
  },

  locationInput: {
    flex: 1,
    minHeight: 46,
    fontSize: 14,
    color: "#183D30",
  },

  locationLoader: {
    marginTop: 12,
  },

  suggestionsContainer: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E5EADF",
  },

  suggestionItem: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F3EA",
  },

  suggestionText: {
    fontSize: 14,
    color: "#183D30",
    fontWeight: "600",
  },

  budgetRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  budgetInputWrapper: {
    flex: 1,
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#E5EADF",
    borderRadius: 13,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F8FAF5",
  },

  budgetInput: {
    flex: 1,
    fontSize: 15,
    color: "#183D30",
    minHeight: 48,
  },

  currency: {
    fontSize: 15,
    fontWeight: "800",
    color: "#52752F",
  },

  button: {
    backgroundColor: "#C5E86C",
    minHeight: 58,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
    marginTop: 7,
    shadowColor: "#183D30",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    color: "#183D30",
    fontSize: 15,
    fontWeight: "900",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(24,61,48,0.48)",
    justifyContent: "flex-end",
  },

  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 21,
    paddingBottom: Platform.OS === "ios" ? 34 : 24,
    maxHeight: "75%",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },

  modalHeaderText: {
    flex: 1,
    paddingRight: 12,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "900",
    color: "#183D30",
  },

  modalSubtitle: {
    fontSize: 13,
    color: "#788579",
    marginTop: 5,
    lineHeight: 19,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#E9EFDF",
    alignItems: "center",
    justifyContent: "center",
  },

  categoriesScroll: {
    flexGrow: 0,
  },

  categoryOption: {
    minHeight: 56,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F3EA",
  },

  categoryOptionSelected: {
    backgroundColor: "#F0F6E2",
    borderRadius: 14,
    borderBottomColor: "transparent",
  },

  categoryOptionLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  categoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#F0F3EA",
    alignItems: "center",
    justifyContent: "center",
  },

  categoryIconSelected: {
    backgroundColor: "#DCEBBE",
  },

  categoryOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#526157",
  },

  categoryOptionTextSelected: {
    color: "#183D30",
    fontWeight: "900",
  },
});
