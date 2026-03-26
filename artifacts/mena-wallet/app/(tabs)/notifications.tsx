import { BellOff, BellRing, CheckCircle, CheckSquare } from "lucide-react-native";
import { Audio } from "expo-av";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { useApp, Notification } from "@/context/AppContext";

const C = Colors.light;

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "الآن";
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  return `منذ ${diffDays} يوم`;
}

export default function NotificationsScreen() {
  const { user, notifications, markNotificationRead, markAllRead, fetchNotifications, unreadCount, refresh, refreshing } =
    useApp();
  const insets = useSafeAreaInsets();
  const prevCountRef = useRef(notifications.length);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    if (!user) router.replace("/");
  }, [user]);

  const playAlertSound = useCallback(async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: "https://www.soundjay.com/buttons/sounds/beep-07.mp3" },
        { shouldPlay: true, volume: 1.0 }
      );
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (e) {
      console.log("Sound not available", e);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "receiver") {
      const newUnread = notifications.filter((n) => !n.isRead).length;
      if (newUnread > 0 && notifications.length > prevCountRef.current) {
        playAlertSound();
      }
    }
    prevCountRef.current = notifications.length;
  }, [notifications, user, playAlertSound]);

  useEffect(() => {
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  const handleNotifPress = useCallback(
    async (notif: Notification) => {
      if (!notif.isRead) {
        await markNotificationRead(notif.id);
      }
      router.push(`/transaction/${notif.transactionId}`);
    },
    [markNotificationRead]
  );

  const renderItem = ({ item }: { item: Notification }) => (
    <Pressable
      style={({ pressed }) => [
        styles.notifCard,
        !item.isRead && styles.notifCardUnread,
        pressed && styles.notifCardPressed,
      ]}
      onPress={() => handleNotifPress(item)}
    >
      <View style={styles.notifIconContainer}>
        <View
          style={[
            styles.notifIcon,
            { backgroundColor: item.isRead ? C.surfaceSecondary : "#EEF2FF" },
          ]}
        >
          {item.title.includes("استلام") || item.title.includes("تأكيد")
            ? <CheckCircle size={22} color={item.isRead ? C.textMuted : C.tint} />
            : <BellRing size={22} color={item.isRead ? C.textMuted : C.tint} />}
        </View>
        {!item.isRead && <View style={styles.unreadDot} />}
      </View>
      <View style={styles.notifContent}>
        <View style={styles.notifHeader}>
          <Text style={[styles.notifTitle, !item.isRead && styles.notifTitleUnread]}>
            {item.title}
          </Text>
          <Text style={styles.notifTime}>{timeAgo(item.createdAt)}</Text>
        </View>
        <Text style={styles.notifBody} numberOfLines={4}>
          {item.body}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) },
        ]}
      >
        <Text style={styles.headerTitle}>الإشعارات</Text>
        {unreadCount > 0 && (
          <Pressable onPress={markAllRead} style={styles.markAllBtn}>
            <CheckSquare size={16} color={C.tint} />
            <Text style={styles.markAllText}>قراءة الكل</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 100) },
        ]}
        refreshControl={
          <RefreshControl refreshing={!!refreshing} onRefresh={refresh} tintColor={C.tint} />
        }
        showsVerticalScrollIndicator={false}
        scrollEnabled={notifications.length > 0}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <BellOff size={56} color={C.textMuted} />
            <Text style={styles.emptyTitle}>لا توجد إشعارات</Text>
            <Text style={styles.emptySubtitle}>ستظهر الإشعارات هنا</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 16, backgroundColor: C.background,
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: C.text },
  markAllBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: "#EEF2FF", borderRadius: 12,
  },
  markAllText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: C.tint },
  listContent: { paddingHorizontal: 20, paddingTop: 4 },
  notifCard: {
    backgroundColor: C.surface, borderRadius: 16, padding: 16,
    flexDirection: "row", gap: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  notifCardUnread: {
    backgroundColor: "#FAFBFF",
    borderLeftWidth: 3, borderLeftColor: C.tint,
  },
  notifCardPressed: { opacity: 0.85 },
  notifIconContainer: { position: "relative" },
  notifIcon: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: "center", alignItems: "center",
  },
  unreadDot: {
    position: "absolute", top: 0, right: 0,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: C.tint, borderWidth: 2, borderColor: C.surface,
  },
  notifContent: { flex: 1, gap: 6 },
  notifHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  notifTitle: { fontSize: 14, fontFamily: "Inter_500Medium", color: C.textSecondary, flex: 1 },
  notifTitleUnread: { fontFamily: "Inter_700Bold", color: C.text },
  notifTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: C.textMuted },
  notifBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: C.textSecondary, lineHeight: 20 },
  separator: { height: 10 },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: C.textSecondary },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.textMuted },
});
