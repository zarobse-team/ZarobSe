import { Redirect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { API_URL } from "../constants/api";

type Destination = "/welcome" | "/onboarding" | "/(tabs)";

export default function Index() {
  const [loading, setLoading] = useState(true);
  const [destination, setDestination] = useState<Destination>("/welcome");

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = await SecureStore.getItemAsync("token");

        if (!token) {
          setDestination("/welcome");
          return;
        }

        const response = await fetch(`${API_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          await SecureStore.deleteItemAsync("token");
          setDestination("/welcome");
          return;
        }

        const onboardingCompleted = await SecureStore.getItemAsync(
          "onboardingCompleted",
        );

        if (onboardingCompleted === "true") {
          setDestination("/(tabs)");
        } else {
          setDestination("/onboarding");
        }
      } catch (error) {
        console.error("Auto login error:", error);
        setDestination("/welcome");
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F5F7F0",
        }}
      >
        <ActivityIndicator size="large" color="#183D30" />
      </View>
    );
  }

  return <Redirect href={destination} />;
}
