import { Bell, CheckCircle, ClipboardList, Clock, LogOut, PlusCircle } from "lucide-react-native";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  Animated,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";

const C = Colors.light;

function formatAmount(amount: number): string {
  return amount.toLocaleString("ar-LY", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("ar-LY", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function HomeScreen() {
  const { user, logout, transactions, notifications, unreadCount, refresh, refreshing } =
    useApp();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!user) {
      router.replace("/");
    }
  }, [user]);

  if (!user) return null;

  const pending = transactions.filter((t) => t.status === "pending");
  const received = transactions.filter((t) => t.status === "received");
  const totalPending = pending.reduce((sum, t) => sum + t.amount, 0);
  const totalReceived = received.reduce((sum, t) => sum + t.amount, 0);
  const recentTransactions = transactions.slice(0, 5);

  const isSender = user.role === "sender";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.contentContainer,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 100),
        },
      ]}
      refreshControl={
        <RefreshControl refreshing={!!refreshing} onRefresh={refresh} tintColor={C.tint} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={styles.greeting}>مرحباً</Text>
            <Text style={styles.userName}>{user.name}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            style={styles.notifBtn}
            onPress={() => router.push("/(tabs)/notifications")}
          >
            <Bell size={22} color={C.text} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
          <Pressable onPress={logout} style={styles.logoutBtn}>
            <LogOut size={20} color={C.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statPending]}>
          <View style={styles.statIcon}>
            <Clock size={20} color={C.warning} />
          </View>
          <Text style={styles.statLabel}>معلقة</Text>
          <Text style={[styles.statAmount, { color: C.warning }]}>
            {formatAmount(totalPending)}
          </Text>
          <Text style={styles.statCurrency}>د.ل</Text>
          <Text style={styles.statCount}>{pending.length} معاملة</Text>
        </View>

        <View style={[styles.statCard, styles.statReceived]}>
          <View style={styles.statIcon}>
            <CheckCircle size={20} color={C.success} />
          </View>
          <Text style={styles.statLabel}>مستلمة</Text>
          <Text style={[styles.statAmount, { color: C.success }]}>
            {formatAmount(totalReceived)}
          </Text>
          <Text style={styles.statCurrency}>د.ل</Text>
          <Text style={styles.statCount}>{received.length} معاملة</Text>
        </View>
      </View>

      {isSender && (
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.addButtonPressed,
          ]}
          onPress={() => router.push("/add-transaction")}
        >
          <PlusCircle size={24} color="#fff" />
          <Text style={styles.addButtonText}>إضافة قيمة جديدة</Text>
        </Pressable>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>أحدث المعاملات</Text>
          <Pressable onPress={() => router.push("/(tabs)/transactions")}>
            <Text style={styles.sectionLink}>عرض الكل</Text>
          </Pressable>
        </View>

        {recentTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <ClipboardList size={48} color={C.textMuted} />
            <Text style={styles.emptyText}>لا توجد معاملات بعد</Text>
          </View>
        ) : (
          recentTransactions.map((tx) => (
            <Pressable
              key={tx.id}
              style={({ pressed }) => [
                styles.txCard,
                pressed && styles.txCardPressed,
              ]}
              onPress={() => router.push(`/transaction/${tx.id}`)}
            >
              <View style={styles.txLeft}>
                <View
                  style={[
                    styles.txStatus,
                    {
                      backgroundColor:
                        tx.status === "pending" ? C.pendingBg : C.receivedBg,
                    },
                  ]}
                >
                  {tx.status === "pending"
                    ? <Clock size={16} color={C.warning} />
                    : <CheckCircle size={16} color={C.success} />}
                </View>
                <View>
                  <Text style={styles.txName}>{tx.senderName}</Text>
                  <Text style={styles.txDate}>{formatDate(tx.createdAt)}</Text>
                </View>
              </View>
              <View style={styles.txRight}>
                <Text style={styles.txAmount}>{formatAmount(tx.amount)}</Text>
                <Text style={styles.txCurrency}>د.ل</Text>
                <View
                  style={[
                    styles.txBadge,
                    {
                      backgroundColor:
                        tx.status === "pending" ? C.pendingBg : C.receivedBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.txBadgeText,
                      {
                        color:
                          tx.status === "pending" ? C.warning : C.success,
                      },
                    ]}
                  >
                    {tx.status === "pending" ? "معلقة" : "مستلمة"}
                  </Text>
                </View>
              </View>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  contentContainer: {
    paddingHorizontal: 20,
    gap: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  greeting: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
  },
  userName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  badge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: C.danger,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  logoutBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    padding: 18,
    alignItems: "flex-start",
    gap: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statPending: {
    backgroundColor: "#FFFBEB",
  },
  statReceived: {
    backgroundColor: "#ECFDF5",
  },
  statIcon: {
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: C.textSecondary,
  },
  statAmount: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  statCurrency: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: C.textSecondary,
    marginTop: -4,
  },
  statCount: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: C.textMuted,
  },
  addButton: {
    backgroundColor: C.tint,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: C.tint,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  addButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  addButtonText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  sectionLink: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: C.tint,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.textMuted,
  },
  txCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  txCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  txLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  txStatus: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  txName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
  },
  txDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    marginTop: 2,
  },
  txRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  txAmount: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  txCurrency: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    marginTop: -4,
  },
  txBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  txBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
});
