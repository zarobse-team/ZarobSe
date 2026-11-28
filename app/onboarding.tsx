import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

const SCREEN_WIDTH = Dimensions.get("window").width;

const C = {
  bg: "#F5F7F0",
  green: "#183D30",
  green2: "#315B46",
  lime: "#C5E86C",
  white: "#FFFFFF",
  muted: "#758176",
  border: "#E5EBDD",
  pale: "#E8EEDD",
};

const slides = [
  {
    eyebrow: "ZARÓBSE • LOKALNA POMOC",
    title: "Zarabiaj,\npomagając innym.",
    description:
      "Podejmuj lokalne zlecenia, pomagaj ludziom i zarabiaj na własnych zasadach.",
    icon: "wallet-outline" as const,
    label: "Twoja aktywność",
    value: "+120 zł",
    detail: "za wykonane zlecenia",
  },
  {
    eyebrow: "ZLECENIA W TWOJEJ OKOLICY",
    title: "Znajdź coś\nblisko siebie.",
    description:
      "Przeglądaj zlecenia w okolicy. Wybieraj te, które pasują do Twojego czasu i umiejętności.",
    icon: "location-outline" as const,
    label: "W pobliżu Ciebie",
    value: "2,4 km",
    detail: "Zlecenia czekają w okolicy",
  },
  {
    eyebrow: "PROSTA KOMUNIKACJA",
    title: "Dogadaj się\nbez problemu.",
    description:
      "Rozmawiaj ze zleceniodawcą przez czat i ustal szczegóły przed rozpoczęciem pracy.",
    icon: "chatbubble-ellipses-outline" as const,
    label: "Nowa wiadomość",
    value: "Hej! Dasz radę jutro?",
    detail: "Czat ze zleceniodawcą",
  },
  {
    eyebrow: "ZAUFANIE I REPUTACJA",
    title: "Buduj swoją\nreputację.",
    description:
      "Realizuj zlecenia, zdobywaj pozytywne oceny i buduj zaufanie w swojej okolicy.",
    icon: "star-outline" as const,
    label: "Twoja reputacja",
    value: "5.0 ★",
    detail: "Zaufanie buduje się działaniem",
  },
];

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slideX = useRef(new Animated.Value(0)).current;
  const slideOpacity = useRef(new Animated.Value(1)).current;
  const transitioning = useRef(false);
  const currentSlideRef = useRef(0);
  const transitionRef = useRef<(direction: number) => void>(() => {});

  const slide = slides[currentSlide];
  const isLastSlide = currentSlide === slides.length - 1;

  const finishOnboarding = async () => {
    await SecureStore.setItemAsync("onboardingCompleted", "true");
    router.replace("/(tabs)");
  };

  const transitionSlide = (direction: number) => {
    if (transitioning.current) return;

    const nextIndex = currentSlideRef.current + direction;

    if (nextIndex < 0) return;

    if (nextIndex >= slides.length) {
      if (direction > 0) {
        finishOnboarding();
      }
      return;
    }

    transitioning.current = true;

    Animated.parallel([
      Animated.timing(slideX, {
        toValue: direction * -SCREEN_WIDTH,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(slideOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      currentSlideRef.current = nextIndex;
      setCurrentSlide(nextIndex);

      slideX.setValue(direction * SCREEN_WIDTH);
      slideOpacity.setValue(0);

      Animated.parallel([
        Animated.timing(slideX, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(slideOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(() => {
        transitioning.current = false;
      });
    });
  };

  transitionRef.current = transitionSlide;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 12 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),

      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -55) {
          transitionRef.current(1);
        } else if (gesture.dx > 55) {
          transitionRef.current(-1);
        }
      },
    }),
  ).current;

  const handleNext = () => {
    if (isLastSlide) {
      finishOnboarding();
    } else {
      transitionSlide(1);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.container}>
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Ionicons name="leaf" size={17} color={C.green} />
            </View>

            <Text style={styles.logoText}>zarobse</Text>
          </View>

          <Pressable
            onPress={finishOnboarding}
            hitSlop={12}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>Pomiń</Text>

            <Ionicons name="arrow-forward" size={14} color={C.muted} />
          </Pressable>
        </View>

        <View style={styles.progressContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressSegment,
                index <= currentSlide && styles.progressSegmentActive,
              ]}
            />
          ))}
        </View>

        <Animated.View
          style={[
            styles.content,
            {
              opacity: slideOpacity,
              transform: [{ translateX: slideX }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.illustration}>
            <View
              style={[
                styles.decorCircleLarge,
                currentSlide === 1 && styles.mapDecor,
                currentSlide === 2 && styles.chatDecor,
                currentSlide === 3 && styles.ratingDecor,
              ]}
            />

            <View style={styles.decorCircleSmall} />

            <View style={styles.illustrationCard}>
              <View style={styles.illustrationCardHeader}>
                <View style={styles.illustrationDot} />

                <Text style={styles.illustrationLabel}>{slide.label}</Text>

                <Ionicons
                  name="ellipsis-horizontal"
                  size={17}
                  color={C.muted}
                />
              </View>

              {currentSlide === 0 && (
                <View style={styles.moneyScene}>
                  <View style={styles.moneyIcon}>
                    <Ionicons name="wallet" size={29} color={C.green} />
                  </View>

                  <View style={styles.moneyInfo}>
                    <Text style={styles.moneyValue}>+120 zł</Text>
                    <Text style={styles.moneyDetail}>Twoje zarobki</Text>
                  </View>

                  <View style={styles.moneyTrend}>
                    <Ionicons name="trending-up" size={19} color={C.lime} />
                  </View>

                  <View style={styles.moneyBars}>
                    {[24, 38, 29, 47, 35, 57, 70].map((height, index) => (
                      <View
                        key={index}
                        style={[
                          styles.moneyBar,
                          { height },
                          index === 6 && styles.moneyBarHighlight,
                        ]}
                      />
                    ))}
                  </View>
                </View>
              )}

              {currentSlide === 1 && (
                <View style={styles.mapScene}>
                  <View style={styles.mapLines}>
                    <View style={styles.mapLineOne} />
                    <View style={styles.mapLineTwo} />
                    <View style={styles.mapLineThree} />
                  </View>

                  <View style={styles.mapPinMain}>
                    <Ionicons name="location" size={27} color={C.green} />
                  </View>

                  <View style={styles.mapPinOne}>
                    <Ionicons name="briefcase" size={14} color={C.green} />
                  </View>

                  <View style={styles.mapPinTwo}>
                    <Ionicons name="basket" size={14} color={C.green} />
                  </View>

                  <View style={styles.mapPinThree}>
                    <Ionicons name="paw" size={14} color={C.green} />
                  </View>

                  <View style={styles.mapDistance}>
                    <Text style={styles.mapDistanceText}>2,4 km</Text>
                  </View>
                </View>
              )}

              {currentSlide === 2 && (
                <View style={styles.chatScene}>
                  <View style={styles.chatBubbleReceived}>
                    <Text style={styles.chatBubbleReceivedText}>
                      Hej! Dasz radę jutro?
                    </Text>
                    <Text style={styles.chatBubbleTime}>10:42</Text>
                  </View>

                  <View style={styles.chatBubbleSent}>
                    <Text style={styles.chatBubbleSentText}>
                      Jasne, chętnie pomogę!
                    </Text>
                    <View style={styles.chatBubbleSentBottom}>
                      <Text style={styles.chatBubbleTimeSent}>10:43</Text>
                      <Ionicons
                        name="checkmark-done"
                        size={13}
                        color={C.lime}
                      />
                    </View>
                  </View>

                  <View style={styles.chatTyping}>
                    <View style={styles.chatTypingDot} />
                    <View style={styles.chatTypingDot} />
                    <View style={styles.chatTypingDot} />
                  </View>
                </View>
              )}

              {currentSlide === 3 && (
                <View style={styles.ratingScene}>
                  <View style={styles.ratingAvatar}>
                    <Ionicons name="person" size={30} color={C.green} />
                  </View>

                  <Text style={styles.ratingNumber}>5.0</Text>

                  <View style={styles.ratingStars}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Ionicons
                        key={star}
                        name="star"
                        size={19}
                        color={C.lime}
                      />
                    ))}
                  </View>

                  <Text style={styles.ratingCaption}>
                    Świetnie wykonana praca!
                  </Text>

                  <View style={styles.ratingBadge}>
                    <Ionicons
                      name="shield-checkmark"
                      size={15}
                      color={C.lime}
                    />
                    <Text style={styles.ratingBadgeText}>Zaufany pomocnik</Text>
                  </View>
                </View>
              )}

              <View style={styles.illustrationBottom}>
                <View style={styles.illustrationBottomIcon}>
                  <Ionicons name="checkmark" size={14} color={C.green} />
                </View>

                <Text style={styles.illustrationBottomText}>ZaróbSe</Text>

                <View style={styles.illustrationBottomPill}>
                  <Text style={styles.illustrationBottomPillText}>
                    {currentSlide === 0
                      ? "ZARABIAJ"
                      : currentSlide === 1
                        ? "LOKALNIE"
                        : currentSlide === 2
                          ? "CZAT"
                          : "5.0"}
                  </Text>
                </View>
              </View>
            </View>

            {currentSlide === 0 && (
              <View style={styles.floatingBadge}>
                <View style={styles.floatingBadgeIcon}>
                  <Ionicons name="flash" size={16} color={C.green} />
                </View>

                <View>
                  <Text style={styles.floatingBadgeTitle}>Małe zadania</Text>
                  <Text style={styles.floatingBadgeSubtitle}>
                    Wielkie możliwości
                  </Text>
                </View>
              </View>
            )}

            {currentSlide === 1 && (
              <View style={styles.floatingBadge}>
                <View style={styles.floatingBadgeIcon}>
                  <Ionicons name="navigate" size={16} color={C.green} />
                </View>

                <View>
                  <Text style={styles.floatingBadgeTitle}>Blisko Ciebie</Text>
                  <Text style={styles.floatingBadgeSubtitle}>
                    Znajdź zlecenie
                  </Text>
                </View>
              </View>
            )}

            {currentSlide === 2 && (
              <View style={styles.floatingBadge}>
                <View style={styles.floatingBadgeIcon}>
                  <Ionicons name="chatbubble" size={16} color={C.green} />
                </View>

                <View>
                  <Text style={styles.floatingBadgeTitle}>Szybki kontakt</Text>
                  <Text style={styles.floatingBadgeSubtitle}>
                    Wszystko w jednym miejscu
                  </Text>
                </View>
              </View>
            )}

            {currentSlide === 3 && (
              <View style={styles.floatingBadge}>
                <View style={styles.floatingBadgeIcon}>
                  <Ionicons name="trophy" size={16} color={C.green} />
                </View>

                <View>
                  <Text style={styles.floatingBadgeTitle}>Dobra robota!</Text>
                  <Text style={styles.floatingBadgeSubtitle}>
                    Buduj swoją ocenę
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.floatingCheck}>
              <Ionicons name="checkmark" size={19} color={C.green} />
            </View>
          </View>

          <View style={styles.textSection}>
            <Text style={styles.eyebrow}>{slide.eyebrow}</Text>

            <Text style={styles.title}>{slide.title}</Text>

            <Text style={styles.description}>{slide.description}</Text>
          </View>
        </Animated.View>

        <View style={styles.bottomSection}>
          <View style={styles.slideCounter}>
            <Text style={styles.slideCounterCurrent}>
              {String(currentSlide + 1).padStart(2, "0")}
            </Text>

            <Text style={styles.slideCounterDivider}>/</Text>

            <Text style={styles.slideCounterTotal}>
              {String(slides.length).padStart(2, "0")}
            </Text>
          </View>

          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.nextButtonText}>
              {isLastSlide ? "Zaczynamy!" : "Dalej"}
            </Text>

            <View style={styles.nextButtonIcon}>
              <Ionicons
                name={isLastSlide ? "checkmark" : "arrow-forward"}
                size={20}
                color={C.green}
              />
            </View>
          </Pressable>

          <Text style={styles.bottomHint}>
            {isLastSlide
              ? "Twoja przygoda zaczyna się teraz"
              : "Przesuń ekran lub kliknij Dalej"}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },

  container: {
    flex: 1,
    paddingHorizontal: 23,
    paddingTop: 8,
    paddingBottom: 12,
  },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
  },

  logo: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  logoText: {
    fontSize: 19,
    fontWeight: "900",
    color: C.green,
    marginLeft: 7,
    letterSpacing: -0.7,
  },

  skipButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },

  skipText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: "700",
  },

  progressContainer: {
    flexDirection: "row",
    gap: 6,
    marginTop: 23,
  },

  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 4,
    backgroundColor: "#DDE4D5",
  },

  progressSegmentActive: {
    backgroundColor: C.green,
  },

  content: {
    flex: 1,
    justifyContent: "center",
  },

  illustration: {
    height: 250,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    marginBottom: 22,
  },

  decorCircleLarge: {
    position: "absolute",
    width: 215,
    height: 215,
    borderRadius: 108,
    backgroundColor: C.pale,
    right: 10,
    top: 8,
  },

  mapDecor: {
    backgroundColor: "#DDE9D5",
  },

  chatDecor: {
    backgroundColor: "#E6EDE0",
  },

  ratingDecor: {
    backgroundColor: "#E5ECD9",
  },

  decorCircleSmall: {
    position: "absolute",
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: C.lime,
    left: 17,
    bottom: 15,
  },

  illustrationCard: {
    width: "88%",
    maxWidth: 330,
    backgroundColor: C.green,
    borderRadius: 25,
    padding: 17,
    shadowColor: C.green,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.14,
    shadowRadius: 15,
    elevation: 5,
  },

  illustrationCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  illustrationDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.lime,
    marginRight: 7,
  },

  illustrationLabel: {
    flex: 1,
    fontSize: 9,
    fontWeight: "800",
    color: "#DCE8D5",
    letterSpacing: 0.6,
  },

  moneyScene: {
    height: 120,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },

  moneyIcon: {
    width: 53,
    height: 53,
    borderRadius: 17,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  moneyInfo: {
    marginLeft: 12,
  },

  moneyValue: {
    fontSize: 24,
    fontWeight: "900",
    color: C.white,
  },

  moneyDetail: {
    color: "#DCE8D5",
    fontSize: 10,
    marginTop: 4,
  },

  moneyTrend: {
    position: "absolute",
    right: 0,
    top: 2,
  },

  moneyBars: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 44,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },

  moneyBar: {
    flex: 1,
    backgroundColor: "#52745E",
    borderRadius: 5,
  },

  moneyBarHighlight: {
    backgroundColor: C.lime,
  },

  mapScene: {
    height: 120,
    position: "relative",
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: "#E8EEDD",
  },

  mapLines: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },

  mapLineOne: {
    position: "absolute",
    top: 25,
    left: -20,
    width: 280,
    height: 13,
    borderRadius: 10,
    backgroundColor: "#D1DDC5",
    transform: [{ rotate: "25deg" }],
  },

  mapLineTwo: {
    position: "absolute",
    top: 60,
    left: -15,
    width: 280,
    height: 10,
    borderRadius: 10,
    backgroundColor: "#D1DDC5",
    transform: [{ rotate: "-22deg" }],
  },

  mapLineThree: {
    position: "absolute",
    top: 10,
    left: 90,
    width: 10,
    height: 170,
    borderRadius: 10,
    backgroundColor: "#D1DDC5",
    transform: [{ rotate: "20deg" }],
  },

  mapPinMain: {
    position: "absolute",
    left: "44%",
    top: "35%",
    width: 37,
    height: 37,
    borderRadius: 14,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  mapPinOne: {
    position: "absolute",
    left: 25,
    top: 20,
    width: 27,
    height: 27,
    borderRadius: 10,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },

  mapPinTwo: {
    position: "absolute",
    right: 35,
    top: 18,
    width: 27,
    height: 27,
    borderRadius: 10,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },

  mapPinThree: {
    position: "absolute",
    left: 65,
    bottom: 15,
    width: 27,
    height: 27,
    borderRadius: 10,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },

  mapDistance: {
    position: "absolute",
    right: 13,
    bottom: 14,
    backgroundColor: C.green,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },

  mapDistanceText: {
    color: C.white,
    fontWeight: "900",
    fontSize: 9,
  },

  chatScene: {
    height: 120,
    justifyContent: "center",
    gap: 9,
  },

  chatBubbleReceived: {
    alignSelf: "flex-start",
    backgroundColor: C.white,
    borderTopLeftRadius: 5,
    borderRadius: 13,
    paddingHorizontal: 11,
    paddingVertical: 9,
    maxWidth: "85%",
  },

  chatBubbleReceivedText: {
    fontSize: 11,
    color: C.green,
    fontWeight: "700",
  },

  chatBubbleTime: {
    fontSize: 8,
    color: C.muted,
    textAlign: "right",
    marginTop: 4,
  },

  chatBubbleSent: {
    alignSelf: "flex-end",
    backgroundColor: C.green2,
    borderTopRightRadius: 5,
    borderRadius: 13,
    paddingHorizontal: 11,
    paddingVertical: 9,
    maxWidth: "85%",
  },

  chatBubbleSentText: {
    fontSize: 11,
    color: C.white,
    fontWeight: "700",
  },

  chatBubbleSentBottom: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },

  chatBubbleTimeSent: {
    fontSize: 8,
    color: "#DCE8D5",
  },

  chatTyping: {
    alignSelf: "flex-start",
    flexDirection: "row",
    backgroundColor: "#52745E",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },

  chatTypingDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.lime,
  },

  ratingScene: {
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },

  ratingAvatar: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },

  ratingNumber: {
    fontSize: 20,
    fontWeight: "900",
    color: C.white,
  },

  ratingStars: {
    flexDirection: "row",
    gap: 3,
    marginTop: 3,
  },

  ratingCaption: {
    color: "#DCE8D5",
    fontSize: 9,
    marginTop: 5,
  },

  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.green2,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 7,
  },

  ratingBadgeText: {
    color: C.white,
    fontSize: 8,
    fontWeight: "800",
  },

  illustrationBottom: {
    backgroundColor: C.green2,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  illustrationBottomIcon: {
    width: 23,
    height: 23,
    borderRadius: 8,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 7,
  },

  illustrationBottomText: {
    flex: 1,
    color: C.white,
    fontSize: 10,
    fontWeight: "700",
  },

  illustrationBottomPill: {
    backgroundColor: C.lime,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },

  illustrationBottomPillText: {
    color: C.green,
    fontSize: 8,
    fontWeight: "900",
  },

  floatingBadge: {
    position: "absolute",
    top: 4,
    right: 0,
    backgroundColor: C.white,
    borderRadius: 15,
    paddingHorizontal: 11,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },

  floatingBadgeIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: C.pale,
    alignItems: "center",
    justifyContent: "center",
  },

  floatingBadgeTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: C.green,
  },

  floatingBadgeSubtitle: {
    fontSize: 8,
    color: C.muted,
    marginTop: 2,
  },

  floatingCheck: {
    position: "absolute",
    right: 16,
    bottom: 8,
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: C.lime,
  },

  textSection: {
    alignItems: "center",
    paddingHorizontal: 5,
  },

  eyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
    color: C.green2,
    textAlign: "center",
    marginBottom: 12,
  },

  title: {
    fontSize: 34,
    lineHeight: 39,
    fontWeight: "900",
    letterSpacing: -1.2,
    color: C.green,
    textAlign: "center",
  },

  description: {
    fontSize: 14,
    lineHeight: 22,
    color: C.muted,
    textAlign: "center",
    marginTop: 13,
    maxWidth: 320,
  },

  bottomSection: {
    paddingTop: 10,
  },

  slideCounter: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  slideCounterCurrent: {
    fontSize: 12,
    fontWeight: "900",
    color: C.green,
  },

  slideCounterDivider: {
    fontSize: 11,
    color: "#A7B0A3",
    marginHorizontal: 5,
  },

  slideCounterTotal: {
    fontSize: 11,
    fontWeight: "700",
    color: "#A7B0A3",
  },

  nextButton: {
    height: 57,
    backgroundColor: C.green,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  nextButtonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "900",
  },

  nextButtonIcon: {
    position: "absolute",
    right: 10,
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },

  bottomHint: {
    textAlign: "center",
    fontSize: 10,
    color: C.muted,
    marginTop: 12,
  },
});
