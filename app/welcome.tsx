import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const C = {
  bg: "#F5F7F0",
  green: "#183D30",
  green2: "#244D3B",
  lime: "#C5E86C",
  white: "#FFFFFF",
  muted: "#758176",
  pale: "#E8EEDD",
};

export default function WelcomeScreen() {
  const { height, width } = useWindowDimensions();

  const compact = height < 750;
  const veryCompact = height < 680;

  const visualHeight = veryCompact ? 170 : compact ? 205 : 245;
  const titleSize = width < 380 ? 34 : 39;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.container, veryCompact && styles.containerCompact]}>
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="leaf" size={19} color={C.green} />
          </View>

          <Text style={styles.logoText}>zarobse</Text>

          <View style={styles.headerTag}>
            <Text style={styles.headerTagText}>LOKALNIE</Text>
          </View>
        </View>

        {/* HEADLINE */}
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>TWOJA OKOLICA. TWOJE MOŻLIWOŚCI.</Text>

          <Text style={[styles.title, { fontSize: titleSize }]}>Zarabiaj</Text>

          <View style={styles.titleRow}>
            <Text style={[styles.title, { fontSize: titleSize }]}>na</Text>

            <View style={styles.highlight}>
              <Text style={[styles.highlightText, { fontSize: titleSize }]}>
                pomaganiu.
              </Text>
            </View>
          </View>

          <Text style={styles.subtitle}>
            Łączymy ludzi, którzy potrzebują pomocy, z tymi, którzy chcą
            zarobić.
          </Text>
        </View>

        {/* HERO CARD */}
        <View style={[styles.visual, { height: visualHeight }]}>
          <View style={styles.heroCard}>
            {/* DEKORACJE TŁA */}
            <View style={styles.bigCircle} />
            <View style={styles.circleOutline} />
            <View style={styles.smallCircle} />

            {/* GÓRNY LABEL */}
            <View style={styles.heroTop}>
              <View style={styles.liveDot} />

              <Text style={styles.heroTopText}>ZLECENIA W TWOJEJ OKOLICY</Text>

              <Ionicons name="location" size={15} color={C.lime} />
            </View>

            {/* TREŚĆ */}
            <View style={styles.heroContent}>
              <View style={styles.heroLeft}>
                <Text style={styles.heroSmall}>ZRÓB COŚ DOBREGO</Text>

                <Text style={styles.heroMoney}>
                  +120
                  <Text style={styles.heroCurrency}> zł</Text>
                </Text>

                <View style={styles.heroDivider} />

                <Text style={styles.heroTask}>Pomoc w przeprowadzce</Text>

                <View style={styles.heroLocation}>
                  <Ionicons name="navigate-outline" size={13} color="#D5E5C6" />

                  <Text style={styles.heroLocationText}>1,2 km od Ciebie</Text>
                </View>
              </View>

              {/* GRAFICZNY ELEMENT PO PRAWEJ */}
              <View style={styles.heroArt}>
                <View style={styles.artCircle}>
                  <Ionicons name="person" size={76} color={C.green} />
                </View>

                <View style={styles.artBadge}>
                  <Ionicons name="checkmark" size={17} color={C.green} />
                </View>
              </View>
            </View>

            {/* DOLNY PASEK */}
            <View style={styles.heroBottom}>
              <View style={styles.heroBottomIcon}>
                <Ionicons name="flash" size={15} color={C.green} />
              </View>

              <Text style={styles.heroBottomText}>Twoja szansa na zarobek</Text>

              <View style={styles.heroArrow}>
                <Ionicons name="arrow-up" size={17} color={C.green} />
              </View>
            </View>
          </View>
        </View>

        {/* BENEFITS */}
        <View style={styles.benefits}>
          <Benefit icon="flash" text="Szybko" />
          <View style={styles.benefitDivider} />
          <Benefit icon="location" text="Blisko" />
          <View style={styles.benefitDivider} />
          <Benefit icon="shield-checkmark" text="Zaufanie" />
        </View>

        {/* BUTTONS */}
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push("/register")}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryText}>Dołącz do ZarobSe</Text>

            <View style={styles.buttonIcon}>
              <Ionicons name="arrow-forward" size={20} color={C.green} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push("/login")}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryPressed,
            ]}
          >
            <Text style={styles.secondaryText}>Mam już konto</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function Benefit({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.benefit}>
      <Ionicons name={icon} size={17} color={C.green} />

      <Text style={styles.benefitText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },

  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
    justifyContent: "space-between",
  },

  containerCompact: {
    paddingTop: 2,
    paddingBottom: 3,
  },

  // HEADER

  header: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
  },

  logo: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  logoText: {
    color: C.green,
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: -1,
    marginLeft: 8,
  },

  headerTag: {
    marginLeft: "auto",
    backgroundColor: C.pale,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  headerTagText: {
    fontSize: 9,
    fontWeight: "900",
    color: C.green,
    letterSpacing: 1,
  },

  // HEADLINE

  heading: {
    marginTop: 4,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    color: C.green2,
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  title: {
    color: C.green,
    fontWeight: "900",
    letterSpacing: -1.8,
    lineHeight: 43,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  highlight: {
    backgroundColor: C.lime,
    borderRadius: 12,
    paddingHorizontal: 8,
    marginLeft: 8,
    transform: [{ rotate: "-2deg" }],
  },

  highlightText: {
    color: C.green,
    fontWeight: "900",
    letterSpacing: -1.8,
    lineHeight: 43,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: C.muted,
    marginTop: 12,
    maxWidth: 320,
  },

  // HERO

  visual: {
    width: "100%",
    marginVertical: 5,
  },

  heroCard: {
    flex: 1,
    backgroundColor: C.green,
    borderRadius: 28,
    padding: 17,
    overflow: "hidden",
  },

  bigCircle: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "#315B46",
    right: -60,
    top: -50,
  },

  circleOutline: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: "#54745C",
    right: -30,
    bottom: -40,
  },

  smallCircle: {
    position: "absolute",
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: C.lime,
    right: 30,
    top: 28,
  },

  heroTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.lime,
    marginRight: 7,
  },

  heroTopText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#D9E7CE",
    flex: 1,
  },

  heroContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
  },

  heroLeft: {
    flex: 1,
    paddingRight: 4,
    zIndex: 2,
  },

  heroSmall: {
    color: "#D0DFC5",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },

  heroMoney: {
    color: C.lime,
    fontSize: 37,
    fontWeight: "900",
    letterSpacing: -1.5,
    marginTop: 3,
  },

  heroCurrency: {
    fontSize: 20,
    fontWeight: "800",
  },

  heroDivider: {
    height: 1,
    width: 105,
    backgroundColor: "#54745C",
    marginVertical: 7,
  },

  heroTask: {
    color: C.white,
    fontSize: 11,
    fontWeight: "800",
  },

  heroLocation: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },

  heroLocationText: {
    color: "#D5E5C6",
    fontSize: 10,
    marginLeft: 4,
  },

  heroArt: {
    width: 105,
    height: 115,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },

  artCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  artBadge: {
    position: "absolute",
    bottom: 4,
    right: 0,
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: C.green,
  },

  // BOTTOM BAR

  heroBottom: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#315B46",
    borderRadius: 13,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },

  heroBottomIcon: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  heroBottomText: {
    flex: 1,
    color: C.white,
    fontSize: 10,
    fontWeight: "700",
    marginLeft: 8,
  },

  heroArrow: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  // BENEFITS

  benefits: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
  },

  benefit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
  },

  benefitText: {
    color: C.green,
    fontSize: 11,
    fontWeight: "800",
  },

  benefitDivider: {
    width: 1,
    height: 17,
    backgroundColor: "#D8E0D1",
  },

  // BUTTONS

  actions: {
    gap: 10,
  },

  primaryButton: {
    height: 57,
    backgroundColor: C.green,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  primaryText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "900",
  },

  buttonIcon: {
    position: "absolute",
    right: 11,
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
  },

  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },

  secondaryButton: {
    height: 49,
    borderRadius: 16,
    backgroundColor: "#E8EDE0",
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryText: {
    color: C.green,
    fontSize: 14,
    fontWeight: "800",
  },

  secondaryPressed: {
    opacity: 0.7,
  },
});
