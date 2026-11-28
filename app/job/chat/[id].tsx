import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { API_URL } from "../../../constants/api";

type Sender = {
  _id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
};

type Message = {
  _id: string;
  job: string;
  sender?: Sender;
  type?: "user" | "system";
  eventKey?: string;
  content: string;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

type CurrentUser = {
  _id: string;
};

export default function JobChatScreen() {
  const { id, applicationId } = useLocalSearchParams<{
    id: string;
    applicationId?: string;
  }>();

  const insets = useSafeAreaInsets();

  const messagesUrl = applicationId
    ? `${API_URL}/api/jobs/applications/${applicationId}/messages`
    : `${API_URL}/api/jobs/${id}/messages`;

  const [messages, setMessages] = useState<Message[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [content, setContent] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const flatListRef = useRef<FlatList<Message>>(null);

  const fetchMessages = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(messagesUrl, {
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
        if (showLoader) {
          Alert.alert(
            "Błąd",
            data.message || "Nie udało się pobrać wiadomości.",
          );
        }

        return;
      }

      setMessages(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Fetch chat messages error:", error);

      if (showLoader) {
        Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
      }
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  const markMessagesAsRead = async () => {
    try {
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        return;
      }

      await fetch(`${messagesUrl}/read`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error("Mark messages as read error:", error);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as CurrentUser;

      setCurrentUserId(data._id);
    } catch (error) {
      console.error("Fetch current user error:", error);
    }
  };

  const sendMessage = async () => {
    const trimmedContent = content.trim();

    if (!trimmedContent || sending) {
      return;
    }

    if (trimmedContent.length > 2000) {
      Alert.alert("Błąd", "Wiadomość może mieć maksymalnie 2000 znaków.");
      return;
    }

    try {
      setSending(true);

      const token = await SecureStore.getItemAsync("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(messagesUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: trimmedContent,
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        Alert.alert("Błąd", data.message || "Nie udało się wysłać wiadomości.");
        return;
      }

      setContent("");

      setMessages((current) => [...current, data as Message]);

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({
          animated: true,
        });
      }, 100);
    } catch (error) {
      console.error("Send chat message error:", error);

      Alert.alert("Błąd", "Nie udało się połączyć z backendem.");
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!id) {
      return;
    }

    const initialize = async () => {
      await fetchCurrentUser();
      await fetchMessages(true);
      await markMessagesAsRead();
    };

    initialize();

    const interval = setInterval(async () => {
      await fetchMessages();
      await markMessagesAsRead();
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, [id, applicationId]);

  useEffect(() => {
    if (messages.length === 0) {
      return;
    }

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({
        animated: false,
      });
    }, 100);
  }, [messages.length]);

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString("pl-PL", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <StatusBar style="dark" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#527A3A" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <StatusBar style="light" />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + 14,
              minHeight: 88 + insets.top,
            },
          ]}
        >
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
          </Pressable>

          <View style={styles.headerTextWrapper}>
            <Text style={styles.headerTitle}>
              {applicationId ? "Rozmowa z kandydatem" : "Czat"}
            </Text>

            <Text style={styles.headerSubtitle}>
              {applicationId
                ? "Rozmowa dotycząca zgłoszenia"
                : "Rozmowa dotycząca zlecenia"}
            </Text>
          </View>

          <View style={styles.headerStatus}>
            <View style={styles.headerStatusDot} />
            <Text style={styles.headerStatusText}>CZAT</Text>
          </View>
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.messagesList,
            messages.length === 0 && styles.emptyMessagesList,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const isSystem = item.type === "system";
            const isMine = item.sender?._id === currentUserId;

            if (isSystem) {
              return (
                <View style={styles.systemMessageRow}>
                  <View style={styles.systemMessageBubble}>
                    <View style={styles.systemMessageIcon}>
                      <Ionicons
                        name="information-circle-outline"
                        size={17}
                        color="#527A3A"
                      />
                    </View>

                    <Text style={styles.systemMessageText}>{item.content}</Text>

                    <Text style={styles.systemMessageTime}>
                      {formatTime(item.createdAt)}
                    </Text>
                  </View>
                </View>
              );
            }

            return (
              <View
                style={[
                  styles.messageRow,
                  isMine ? styles.myMessageRow : styles.otherMessageRow,
                ]}
              >
                <View
                  style={[
                    styles.messageBubble,
                    isMine ? styles.myMessageBubble : styles.otherMessageBubble,
                  ]}
                >
                  {!isMine && (
                    <Text style={styles.senderName}>
                      {item.sender?.firstName} {item.sender?.lastName}
                    </Text>
                  )}

                  <Text
                    style={[styles.messageText, isMine && styles.myMessageText]}
                  >
                    {item.content}
                  </Text>

                  <View style={styles.messageFooter}>
                    <Text
                      style={[
                        styles.messageTime,
                        isMine && styles.myMessageTime,
                      ]}
                    >
                      {formatTime(item.createdAt)}
                    </Text>

                    {isMine && (
                      <Ionicons
                        name={item.readAt ? "checkmark-done" : "checkmark"}
                        size={15}
                        color={item.readAt ? "#C5E86C" : "#D0DDCE"}
                      />
                    )}
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={34}
                  color="#527A3A"
                />
              </View>

              <Text style={styles.emptyTitle}>Zacznij rozmowę</Text>

              <Text style={styles.emptyText}>
                Nie ma jeszcze żadnych wiadomości. Napisz pierwszą wiadomość
                dotyczącą tego zlecenia.
              </Text>
            </View>
          }
        />

        <View
          style={[
            styles.inputContainer,
            {
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="Napisz wiadomość..."
            placeholderTextColor="#98A394"
            style={styles.input}
            multiline
            maxLength={2000}
          />

          <Pressable
            style={[
              styles.sendButton,
              (!content.trim() || sending) && styles.sendButtonDisabled,
            ]}
            onPress={sendMessage}
            disabled={!content.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#183D30" />
            ) : (
              <Ionicons name="send" size={19} color="#183D30" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
  },

  header: {
    minHeight: 88,
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#183D30",
    borderBottomLeftRadius: 23,
    borderBottomRightRadius: 23,
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },

  headerTextWrapper: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },

  headerSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#D0DDCE",
  },

  headerStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.12)",
  },

  headerStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#C5E86C",
  },

  headerStatusText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
    color: "#FFFFFF",
  },

  messagesList: {
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 18,
  },

  emptyMessagesList: {
    flexGrow: 1,
    justifyContent: "center",
  },

  messageRow: {
    width: "100%",
    marginBottom: 13,
  },

  myMessageRow: {
    alignItems: "flex-end",
  },

  otherMessageRow: {
    alignItems: "flex-start",
  },

  messageBubble: {
    maxWidth: "84%",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },

  myMessageBubble: {
    backgroundColor: "#183D30",
    borderBottomRightRadius: 5,
  },

  otherMessageBubble: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: "#E5EADF",
    shadowColor: "#183D30",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },

  senderName: {
    fontSize: 11,
    fontWeight: "900",
    color: "#527A3A",
    marginBottom: 5,
  },

  messageText: {
    fontSize: 15,
    lineHeight: 22,
    color: "#35463A",
  },

  myMessageText: {
    color: "#FFFFFF",
  },

  messageFooter: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },

  messageTime: {
    fontSize: 10,
    color: "#98A394",
  },

  myMessageTime: {
    color: "#D0DDCE",
  },

  systemMessageRow: {
    width: "100%",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 3,
  },

  systemMessageBubble: {
    maxWidth: "90%",
    backgroundColor: "#E9EFDF",
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 11,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#DCE7D1",
  },

  systemMessageIcon: {
    width: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  systemMessageText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#52664E",
    textAlign: "center",
    fontWeight: "600",
  },

  systemMessageTime: {
    fontSize: 10,
    color: "#91A092",
  },

  emptyContainer: {
    alignItems: "center",
    paddingHorizontal: 32,
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: "#E9EFDF",
    borderWidth: 1,
    borderColor: "#DCE7D1",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "900",
    color: "#183D30",
  },

  emptyText: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 20,
    color: "#849184",
    textAlign: "center",
  },

  inputContainer: {
    paddingHorizontal: 14,
    paddingTop: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5EADF",
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },

  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    borderRadius: 17,
    backgroundColor: "#F5F7F0",
    borderWidth: 1,
    borderColor: "#E5EADF",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 11,
    fontSize: 15,
    color: "#183D30",
  },

  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#C5E86C",
    alignItems: "center",
    justifyContent: "center",
  },

  sendButtonDisabled: {
    opacity: 0.45,
  },
});
