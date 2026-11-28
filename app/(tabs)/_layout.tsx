import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarStyle: {
          height: 92,
          paddingTop: 8,
          paddingBottom: 12,
          borderTopWidth: 1,
          borderTopColor: "#E5EADF",
          backgroundColor: "#FFFFFF",
          elevation: 8,
          shadowColor: "#183D30",
          shadowOffset: {
            width: 0,
            height: -3,
          },
          shadowOpacity: 0.04,
          shadowRadius: 8,
        },

        tabBarActiveTintColor: "#183D30",
        tabBarInactiveTintColor: "#94A397",

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          marginTop: 3,
        },

        tabBarItemStyle: {
          paddingHorizontal: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Przeglądaj",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "search" : "search-outline"}
              size={size}
              color={focused ? "#183D30" : "#94A397"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="map"
        options={{
          title: "Mapa",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "map" : "map-outline"}
              size={size}
              color={focused ? "#183D30" : "#94A397"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="post"
        options={{
          title: "Dodaj",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "add-circle" : "add-circle-outline"}
              size={size + 2}
              color={focused ? "#183D30" : "#94A397"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="my-jobs"
        options={{
          title: "Moje",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "briefcase" : "briefcase-outline"}
              size={size}
              color={focused ? "#183D30" : "#94A397"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={size}
              color={focused ? "#183D30" : "#94A397"}
            />
          ),
        }}
      />
    </Tabs>
  );
}
