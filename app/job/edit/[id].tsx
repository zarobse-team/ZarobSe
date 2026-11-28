import { Ionicons } from "@expo/vector-icons";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { fetch as expoFetch } from "expo/fetch";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DraggableFlatList, {
  ScaleDecorator,
  type RenderItemParams,
} from "react-native-draggable-flatlist";
import { SafeAreaView } from "react-native-safe-area-context";

import { API_URL } from "../../../constants/api";
import { JOB_CATEGORIES } from "../../../constants/categories";

const MAX_IMAGES = 5;

type JobCategory = (typeof JOB_CATEGORIES)[number];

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

type Job = {
  _id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  budget: number;
  images?: string[];
};

type EditableImage = {
  id: string;
  uri: string;
  kind: "existing" | "new";
};

export default function EditJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [city, setCity] = useState("");
  const [budget, setBudget] = useState("");

  const [images, setImages] = useState<EditableImage[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  const isValidCategory = JOB_CATEGORIES.includes(
    category as (typeof JOB_CATEGORIES)[number],
  );

  const fetchJob = async () => {
    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/jobs/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = (await response.json()) as Job;

      if (!response.ok) {
        Alert.alert("Błąd", "Nie udało się pobrać zlecenia.");
        return;
      }

      setTitle(data.title || "");
      setDescription(data.description || "");
      setCategory(data.category || "");
      setCity(data.city || "");
      setBudget(String(data.budget ?? ""));

      setImages(
        Array.isArray(data.images)
          ? data.images.map((uri, index) => ({
              id: `existing-${index}-${uri}`,
              uri,
              kind: "existing" as const,
            }))
          : [],
      );
    } catch (error) {
      console.error("Edit job fetch error:", error);
      Alert.alert("Błąd połączenia", "Nie udało się połączyć z backendem.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchJob();
    }
  }, [id]);

  const totalImages = images.length;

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

  const removeImage = (imageId: string) => {
    setImages((current) => current.filter((image) => image.id !== imageId));
  };

  const pickImages = async () => {
    if (totalImages >= MAX_IMAGES) {
      Alert.alert(
        "Limit zdjęć",
        `Możesz mieć maksymalnie ${MAX_IMAGES} zdjęć.`,
      );
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Brak uprawnień", "Aplikacja potrzebuje dostępu do galerii.");
      return;
    }

    const remaining = MAX_IMAGES - totalImages;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });

    if (result.canceled) {
      return;
    }

    const selected: EditableImage[] = result.assets
      .slice(0, remaining)
      .map((asset, index) => ({
        id: `new-${Date.now()}-${index}-${asset.uri}`,
        uri: asset.uri,
        kind: "new",
      }));

    setImages((current) => [...current, ...selected]);
  };

  const takePhoto = async () => {
    if (totalImages >= MAX_IMAGES) {
      Alert.alert(
        "Limit zdjęć",
        `Możesz mieć maksymalnie ${MAX_IMAGES} zdjęć.`,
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
        id: `new-${Date.now()}-${asset.uri}`,
        uri: asset.uri,
        kind: "new",
      },
    ]);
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

    formData.append("file", file as any);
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

  const uploadAndBuildFinalImages = async () => {
    const finalImages: string[] = [];

    for (const image of images) {
      if (image.kind === "existing") {
        finalImages.push(image.uri);
      } else {
        const uploadedUrl = await uploadImageToCloudinary(image.uri);
        finalImages.push(uploadedUrl);
      }
    }

    return finalImages;
  };

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedCity = city.trim();
    const numericBudget = Number(budget.replace(",", "."));

    if (
      !trimmedTitle ||
      !trimmedDescription ||
      !category ||
      !trimmedCity ||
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

    if (!isValidCategory) {
      Alert.alert(
        "Błąd",
        "To zlecenie ma starą kategorię. Wybierz kategorię z aktualnej listy.",
      );
      return;
    }

    if (Number.isNaN(numericBudget) || numericBudget < 0) {
      Alert.alert("Błąd", "Podaj poprawny budżet.");
      return;
    }

    if (totalImages > MAX_IMAGES) {
      Alert.alert("Błąd", `Możesz mieć maksymalnie ${MAX_IMAGES} zdjęć.`);
      return;
    }

    try {
      setSaving(true);
      Keyboard.dismiss();

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const finalImages = await uploadAndBuildFinalImages();

      const response = await fetch(`${API_URL}/api/jobs/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: trimmedTitle,
          description: trimmedDescription,
          category,
          city: trimmedCity,
          budget: numericBudget,
          images: finalImages,
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się zapisać zmian.");
        return;
      }

      Alert.alert("Gotowe", "Zlecenie zostało zaktualizowane.", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Edit job error:", error);

      const message =
        error instanceof Error ? error.message : "Nie udało się zapisać zmian.";

      Alert.alert("Błąd", message);
    } finally {
      setSaving(false);
    }
  };

  const renderImage = ({
    item,
    drag,
    isActive,
    getIndex,
  }: RenderItemParams<EditableImage>) => {
    const index = getIndex() ?? 0;
    const isCover = index === 0;

    return (
      <ScaleDecorator>
        <Pressable
          onLongPress={drag}
          delayLongPress={150}
          disabled={saving}
          style={[styles.imageWrapper, isActive && styles.imageWrapperActive]}
        >
          <Image source={{ uri: item.uri }} style={styles.previewImage} />

          {isCover && (
            <View style={styles.coverBadge}>
              <Ionicons name="star" size={11} color="#183D30" />
              <Text style={styles.coverBadgeText}>OKŁADKA</Text>
            </View>
          )}

          {!isCover && (
            <View
              style={[
                styles.imageTypeBadge,
                item.kind === "new" && styles.newImageBadge,
              ]}
            >
              <Text style={styles.imageTypeBadgeText}>
                {item.kind === "new" ? "NOWE" : "ZAPISANE"}
              </Text>
            </View>
          )}

          <View style={styles.dragHint}>
            <Ionicons name="reorder-three-outline" size={19} color="#FFFFFF" />
          </View>

          <Pressable
            style={styles.removeImageButton}
            onPress={() => removeImage(item.id)}
            hitSlop={8}
            disabled={saving}
          >
            <Ionicons name="close" size={17} color="#FFFFFF" />
          </Pressable>
        </Pressable>
      </ScaleDecorator>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#183D30" />
          <Text style={styles.loadingText}>Wczytywanie zlecenia...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScrollBeginDrag={() => Keyboard.dismiss()}
        >
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="create-outline" size={23} color="#183D30" />
            </View>

            <Text style={styles.eyebrow}>TWOJE OGŁOSZENIE</Text>
            <Text style={styles.title}>Edytuj zlecenie</Text>
            <Text style={styles.subtitle}>
              Zaktualizuj informacje i ustaw zdjęcia w odpowiedniej kolejności.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Tytuł zlecenia</Text>

            <TextInput
              value={title}
              onChangeText={setTitle}
              style={styles.input}
              placeholder="Np. Pomoc przy przeprowadzce"
              placeholderTextColor="#A0AA9F"
              maxLength={100}
              returnKeyType="next"
            />

            <Text style={styles.fieldHint}>{title.length}/100 znaków</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.labelRow}>
              <Text style={styles.labelNoMargin}>Opis zlecenia</Text>
              <Text style={styles.counter}>{description.length}/1000</Text>
            </View>

            <TextInput
              value={description}
              onChangeText={setDescription}
              style={styles.descriptionInput}
              placeholder="Opisz, czego potrzebujesz..."
              placeholderTextColor="#A0AA9F"
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.card}>
            <View style={styles.photosHeader}>
              <View style={styles.photosHeaderText}>
                <Text style={styles.labelNoMargin}>Zdjęcia</Text>
                <Text style={styles.photosSubtitle}>
                  Ustaw kolejność, dodaj lub usuń zdjęcia
                </Text>
              </View>

              <View style={styles.photoCounter}>
                <Text style={styles.photoCounterText}>
                  {totalImages}/{MAX_IMAGES}
                </Text>
              </View>
            </View>

            <View style={styles.coverHint}>
              <View style={styles.coverHintIcon}>
                <Ionicons name="star" size={17} color="#183D30" />
              </View>
              <View style={styles.coverHintContent}>
                <Text style={styles.coverHintTitle}>
                  Pierwsze zdjęcie będzie okładką
                </Text>
                <Text style={styles.coverHintText}>
                  Przytrzymaj zdjęcie i przeciągnij je, aby zmienić kolejność.
                </Text>
              </View>
            </View>

            {totalImages > 0 && (
              <DraggableFlatList
                data={images}
                horizontal
                keyExtractor={(item) => item.id}
                renderItem={renderImage}
                onDragEnd={({ data }) => setImages(data)}
                activationDistance={8}
                containerStyle={styles.draggableList}
                contentContainerStyle={styles.imagesRow}
                showsHorizontalScrollIndicator={false}
                scrollEnabled={!saving}
              />
            )}

            {totalImages === 0 && (
              <View style={styles.emptyPhotos}>
                <Ionicons name="images-outline" size={30} color="#A2B09F" />
                <Text style={styles.emptyPhotosTitle}>Brak zdjęć</Text>
                <Text style={styles.emptyPhotosText}>
                  Możesz dodać maksymalnie 5 zdjęć do ogłoszenia.
                </Text>
              </View>
            )}

            {totalImages < MAX_IMAGES && (
              <Pressable
                style={styles.addPhotoButton}
                onPress={showImageSourceOptions}
                disabled={saving}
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

                <Ionicons name="chevron-forward" size={20} color="#94A397" />
              </Pressable>
            )}

            {totalImages === MAX_IMAGES && (
              <View style={styles.limitInfo}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={17}
                  color="#55734A"
                />
                <Text style={styles.limitInfoText}>
                  Wykorzystano limit 5 zdjęć.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Kategoria</Text>

            <Pressable
              style={[
                styles.categorySelector,
                category !== "" &&
                  !isValidCategory &&
                  styles.categorySelectorInvalid,
              ]}
              onPress={openCategoryModal}
              disabled={saving}
            >
              <View style={styles.categorySelectorLeft}>
                <View style={styles.categorySelectorIcon}>
                  <Ionicons
                    name={getCategoryIcon(category)}
                    size={19}
                    color={
                      category !== "" && !isValidCategory
                        ? "#C34D43"
                        : "#183D30"
                    }
                  />
                </View>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.categorySelectorText,
                    !category && styles.categoryPlaceholder,
                    category !== "" &&
                      !isValidCategory &&
                      styles.invalidCategoryText,
                  ]}
                >
                  {category || "Wybierz kategorię"}
                </Text>
              </View>

              <Ionicons name="chevron-down" size={20} color="#718071" />
            </Pressable>

            {category !== "" && !isValidCategory && (
              <View style={styles.categoryWarning}>
                <Ionicons
                  name="alert-circle-outline"
                  size={17}
                  color="#C34D43"
                />
                <Text style={styles.categoryWarningText}>
                  To stara kategoria. Wybierz nową kategorię z listy.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Miejscowość</Text>

            <View style={styles.inputWithIcon}>
              <Ionicons name="location-outline" size={19} color="#718071" />
              <TextInput
                value={city}
                onChangeText={setCity}
                style={styles.locationInput}
                placeholder="Wpisz miejscowość"
                placeholderTextColor="#A0AA9F"
                maxLength={80}
                returnKeyType="done"
                onSubmitEditing={() => Keyboard.dismiss()}
              />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Budżet</Text>

            <View style={styles.budgetInputWrapper}>
              <Ionicons name="wallet-outline" size={19} color="#718071" />
              <TextInput
                value={budget}
                onChangeText={setBudget}
                style={styles.budgetInput}
                placeholder="Podaj kwotę"
                placeholderTextColor="#A0AA9F"
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={() => Keyboard.dismiss()}
              />
              <Text style={styles.currency}>zł</Text>
            </View>
          </View>

          <Pressable
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <>
                <ActivityIndicator color="#183D30" />
                <Text style={styles.saveButtonText}>Zapisywanie...</Text>
              </>
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={21}
                  color="#183D30"
                />
                <Text style={styles.saveButtonText}>Zapisz zmiany</Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelButtonText}>Anuluj</Text>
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
                hitSlop={10}
              >
                <Ionicons name="close" size={23} color="#526253" />
              </Pressable>
            </View>

            <ScrollView
              style={styles.categoriesScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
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
                          color={isSelected ? "#183D30" : "#718071"}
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
                        color="#183D30"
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: "#718071",
    fontWeight: "500",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 22,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#E6EDD9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#718071",
    marginBottom: 7,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: "#183D30",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#718071",
    marginTop: 7,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#E9EEE3",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#526253",
    marginBottom: 11,
  },
  labelNoMargin: {
    fontSize: 14,
    fontWeight: "800",
    color: "#183D30",
  },
  input: {
    fontSize: 16,
    color: "#183D30",
    minHeight: 28,
    paddingVertical: 3,
  },
  fieldHint: {
    fontSize: 11,
    color: "#A0AA9F",
    textAlign: "right",
    marginTop: 5,
  },
  descriptionInput: {
    fontSize: 15,
    lineHeight: 22,
    color: "#183D30",
    minHeight: 120,
    paddingTop: 3,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  counter: {
    fontSize: 12,
    color: "#94A397",
    fontWeight: "600",
  },
  photosHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  photosHeaderText: {
    flex: 1,
  },
  photosSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#879486",
  },
  photoCounter: {
    backgroundColor: "#E9EFDF",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  photoCounterText: {
    color: "#183D30",
    fontSize: 12,
    fontWeight: "800",
  },
  coverHint: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F4E8",
    borderRadius: 13,
    padding: 11,
    marginBottom: 14,
    gap: 10,
  },
  coverHintIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },
  coverHintContent: {
    flex: 1,
  },
  coverHintTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#183D30",
  },
  coverHintText: {
    fontSize: 11,
    lineHeight: 16,
    color: "#718071",
    marginTop: 3,
  },
  draggableList: {
    flexGrow: 0,
  },
  imagesRow: {
    gap: 10,
    paddingBottom: 14,
    paddingRight: 4,
  },
  imageWrapper: {
    width: 116,
    height: 116,
    position: "relative",
    borderRadius: 15,
    backgroundColor: "#E9EEE3",
  },
  imageWrapperActive: {
    opacity: 0.85,
    transform: [{ scale: 1.04 }],
  },
  previewImage: {
    width: "100%",
    height: "100%",
    borderRadius: 15,
    backgroundColor: "#E9EEE3",
  },
  coverBadge: {
    position: "absolute",
    bottom: 7,
    left: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#C5E86C",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  coverBadgeText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#183D30",
  },
  imageTypeBadge: {
    position: "absolute",
    bottom: 7,
    left: 7,
    backgroundColor: "rgba(24, 61, 48, 0.82)",
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  newImageBadge: {
    backgroundColor: "rgba(89, 125, 55, 0.92)",
  },
  imageTypeBadgeText: {
    fontSize: 8,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  dragHint: {
    position: "absolute",
    top: 7,
    left: 7,
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: "rgba(24, 61, 48, 0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  removeImageButton: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "rgba(24, 35, 28, 0.82)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },
  emptyPhotos: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAF5",
    borderWidth: 1,
    borderColor: "#E6ECDF",
    borderStyle: "dashed",
    borderRadius: 15,
    paddingVertical: 24,
    paddingHorizontal: 18,
    marginBottom: 13,
  },
  emptyPhotosTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#526253",
    marginTop: 8,
  },
  emptyPhotosText: {
    fontSize: 11,
    color: "#94A397",
    textAlign: "center",
    marginTop: 4,
  },
  addPhotoButton: {
    minHeight: 68,
    borderWidth: 1,
    borderColor: "#DCE6D2",
    backgroundColor: "#F8FAF5",
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  addPhotoIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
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
    fontSize: 11,
    color: "#879486",
  },
  limitInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 12,
  },
  limitInfoText: {
    fontSize: 12,
    color: "#55734A",
    fontWeight: "600",
  },
  categorySelector: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#E2E9DC",
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAF5",
  },
  categorySelectorInvalid: {
    borderColor: "#E7B5AC",
    backgroundColor: "#FFF7F5",
  },
  categorySelectorLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 10,
  },
  categorySelectorIcon: {
    width: 34,
    height: 34,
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
    color: "#A0AA9F",
    fontWeight: "500",
  },
  invalidCategoryText: {
    color: "#C34D43",
  },
  categoryWarning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 9,
  },
  categoryWarningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: "#C34D43",
  },
  inputWithIcon: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E7ECE2",
  },
  locationInput: {
    flex: 1,
    fontSize: 15,
    color: "#183D30",
    paddingVertical: 8,
  },
  budgetInputWrapper: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E7ECE2",
  },
  budgetInput: {
    flex: 1,
    fontSize: 16,
    color: "#183D30",
    paddingVertical: 8,
  },
  currency: {
    fontSize: 15,
    fontWeight: "800",
    color: "#526253",
  },
  saveButton: {
    backgroundColor: "#C5E86C",
    minHeight: 58,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
    marginTop: 8,
    shadowColor: "#183D30",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#183D30",
    fontSize: 16,
    fontWeight: "900",
  },
  cancelButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 17,
  },
  cancelButtonText: {
    color: "#718071",
    fontSize: 14,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(18, 37, 27, 0.48)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 22,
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
    lineHeight: 19,
    color: "#718071",
    marginTop: 5,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F0F3EA",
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
    backgroundColor: "#F0F4E8",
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
    backgroundColor: "#DCE9C8",
  },
  categoryOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#526253",
  },
  categoryOptionTextSelected: {
    color: "#183D30",
    fontWeight: "800",
  },
});
