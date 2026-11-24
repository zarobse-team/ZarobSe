import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { API_URL } from "../constants/api";

type NotificationItem = {
  _id: string;
  type:
    | "new_message"
    | "new_application"
    | "worker_selected"
    | "job_status"
    | "new_review";
  title: string;
  body: string;
  job?: string;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      }

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Nie udało się pobrać powiadomień");
      }

      const data = await response.json();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      Alert.alert("Błąd", "Nie udało się pobrać powiadomień.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications]),
  );

  const markAsRead = async (notification: NotificationItem) => {
    try {
      const token = await SecureStore.getItemAsync("token");

      if (!token) return;

      if (!notification.isRead) {
        const response = await fetch(
          `${API_URL}/api/notifications/${notification._id}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error("Nie udało się oznaczyć powiadomienia");
        }

        setNotifications((current) =>
          current.map((item) =>
            item._id === notification._id ? { ...item, isRead: true } : item,
          ),
        );
      }

      if (notification.job) {
        router.push({
          pathname: "/job/[id]",
          params: { id: notification.job },
        });
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Błąd", "Nie udało się otworzyć powiadomienia.");
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    try {
      setMarkingAll(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) return;

      const response = await fetch(`${API_URL}/api/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Nie udało się oznaczyć powiadomień");
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true })),
      );
    } catch (error) {
      console.error(error);
      Alert.alert("Błąd", "Nie udało się zaktualizować powiadomień.");
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const getNotificationIcon = (
    type: NotificationItem["type"],
  ): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case "new_message":
        return "chatbubble-ellipses-outline";
      case "new_application":
        return "person-add-outline";
      case "worker_selected":
        return "checkmark-circle-outline";
      case "job_status":
        return "briefcase-outline";
      case "new_review":
        return "star-outline";
      default:
        return "notifications-outline";
    }
  };

  const getNotificationColor = (type: NotificationItem["type"]) => {
    switch (type) {
      case "new_message":
        return {
          background: "#E9EFDF",
          color: "#527A3A",
        };
      case "new_application":
        return {
          background: "#EDF1E3",
          color: "#527A3A",
        };
      case "worker_selected":
        return {
          background: "#E5F0D8",
          color: "#527A3A",
        };
      case "job_status":
        return {
          background: "#F1F0DF",
          color: "#8B7838",
        };
      case "new_review":
        return {
          background: "#FFF4D9",
          color: "#A97816",
        };
      default:
        return {
          background: "#E9EFDF",
          color: "#527A3A",
        };
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("pl-PL", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
      <StatusBar style="light" />

      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 16,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </Pressable>

          <View style={styles.headerTitleWrapper}>
            <Text style={styles.heading}>Powiadomienia</Text>
            <Text style={styles.headerSubtitle}>
              Wszystko, co dzieje się z Twoimi zleceniami
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="notifications" size={22} color="#183D30" />
            {unreadCount > 0 && <View style={styles.headerIconDot} />}
          </View>
        </View>

        <View style={styles.headerBottom}>
          <View style={styles.unreadInfo}>
            <View style={styles.unreadIndicator} />
            <Text style={styles.unreadText}>
              {unreadCount === 0
                ? "Wszystko przeczytane"
                : `${unreadCount} nieprzeczytanych`}
            </Text>
          </View>

          <Pressable
            style={[
              styles.markAllButton,
              unreadCount === 0 && styles.markAllButtonDisabled,
            ]}
            onPress={markAllAsRead}
            disabled={unreadCount === 0 || markingAll}
          >
            {markingAll ? (
              <ActivityIndicator size="small" color="#C5E86C" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-done"
                  size={16}
                  color={unreadCount > 0 ? "#C5E86C" : "#9AA697"}
                />
                <Text
                  style={[
                    styles.markAllText,
                    unreadCount === 0 && styles.markAllTextDisabled,
                  ]}
                >
                  Przeczytaj wszystkie
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#527A3A" />
          <Text style={styles.loadingText}>Ładowanie powiadomień...</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.list,
            notifications.length === 0 && styles.emptyList,
          ]}
          showsVerticalScrollIndicator={false}
          onRefresh={() => loadNotifications(true)}
          refreshing={refreshing}
          ListHeaderComponent={
            notifications.length > 0 ? (
              <View style={styles.listHeading}>
                <Text style={styles.listHeadingTitle}>Ostatnia aktywność</Text>
                <Text style={styles.listHeadingCount}>
                  {notifications.length}
                </Text>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={37}
                  color="#527A3A"
                />
              </View>

              <Text style={styles.emptyTitle}>Na razie cisza!</Text>

              <Text style={styles.emptyText}>
                Nie masz jeszcze żadnych powiadomień. Gdy pojawi się coś nowego,
                znajdziesz to właśnie tutaj.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const iconStyle = getNotificationColor(item.type);

            return (
              <Pressable
                onPress={() => markAsRead(item)}
                style={({ pressed }) => [
                  styles.notification,
                  !item.isRead && styles.unreadNotification,
                  pressed && styles.notificationPressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: iconStyle.background },
                  ]}
                >
                  <Ionicons
                    name={getNotificationIcon(item.type)}
                    size={22}
                    color={iconStyle.color}
                  />
                </View>

                <View style={styles.content}>
                  <View style={styles.notificationTitleRow}>
                    <Text
                      style={[styles.title, !item.isRead && styles.unreadTitle]}
                    >
                      {item.title}
                    </Text>

                    {!item.isRead && <View style={styles.dot} />}
                  </View>

                  <Text style={styles.body}>{item.body}</Text>

                  <View style={styles.dateRow}>
                    <Ionicons name="time-outline" size={12} color="#9AA697" />
                    <Text style={styles.date}>
                      {formatDate(item.createdAt)}
                    </Text>
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={18} color="#A0AA9B" />
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F0",
  },

  header: {
    backgroundColor: "#183D30",
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 27,
    borderBottomRightRadius: 27,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    marginRight: 13,
  },

  headerTitleWrapper: {
    flex: 1,
  },

  heading: {
    fontSize: 21,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },

  headerSubtitle: {
    fontSize: 11,
    color: "#D0DDCE",
    marginTop: 4,
  },

  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  headerIconDot: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#E45D4D",
    right: 7,
    top: 7,
    borderWidth: 1.5,
    borderColor: "#C5E86C",
  },

  headerBottom: {
    marginTop: 21,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  unreadInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  unreadIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#C5E86C",
  },

  unreadText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  markAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
  },

  markAllButtonDisabled: {
    backgroundColor: "rgba(255,255,255,0.05)",
  },

  markAllText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#C5E86C",
  },

  markAllTextDisabled: {
    color: "#9AA697",
  },

  list: {
    paddingHorizontal: 17,
    paddingTop: 21,
    paddingBottom: 35,
    flexGrow: 1,
  },

  listHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 9,
  },

  listHeadingTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#183D30",
    letterSpacing: -0.2,
  },

  listHeadingCount: {
    minWidth: 23,
    height: 23,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: "#E9EFDF",
    textAlign: "center",
    textAlignVertical: "center",
    overflow: "hidden",
    color: "#527A3A",
    fontSize: 11,
    fontWeight: "900",
    lineHeight: 23,
    includeFontPadding: false,
  },

  notification: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 14,
    marginBottom: 11,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E8EDE3",
  },

  unreadNotification: {
    backgroundColor: "#FFFFFF",
    borderColor: "#C5D8A9",
    borderLeftWidth: 4,
    borderLeftColor: "#A5CD57",
  },

  notificationPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },

  iconBox: {
    width: 47,
    height: 47,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    flex: 1,
  },

  notificationTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  title: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    color: "#526052",
  },

  unreadTitle: {
    color: "#183D30",
    fontWeight: "900",
  },

  body: {
    fontSize: 12,
    lineHeight: 18,
    color: "#718075",
    marginTop: 5,
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 9,
  },

  date: {
    fontSize: 10,
    color: "#9AA697",
    fontWeight: "600",
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#A5CD57",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },

  loadingText: {
    fontSize: 13,
    color: "#849184",
    fontWeight: "600",
  },

  emptyList: {
    flexGrow: 1,
  },

  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingVertical: 50,
  },

  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: "#E9EFDF",
    borderWidth: 1,
    borderColor: "#DCE7D1",
    justifyContent: "center",
    alignItems: "center",
  },

  emptyTitle: {
    marginTop: 18,
    fontSize: 19,
    fontWeight: "900",
    color: "#183D30",
  },

  emptyText: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 21,
    color: "#849184",
    textAlign: "center",
  },
});
