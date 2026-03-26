import { ArrowLeft, BadgeCheck, Calendar, CheckCircle, Clock, FileText, Trash2, User, UserCheck, Users } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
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
  return amount.toLocaleString("ar-LY", { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("ar-LY", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, transactions, confirmTransaction, deleteTransaction } = useApp();
  const insets = useSafeAreaInsets();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) router.replace("/");
  }, [user]);

  if (!user) return null;

  const transaction = transactions.find((t) => t.id === id);

  if (!transaction) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.notFound}>المعاملة غير موجودة</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  const canConfirm = user.role === "receiver" && transaction.status === "pending";
  const canDelete = user.role === "sender";
  const isPending = transaction.status === "pending";
  const remaining = transaction.amount - transaction.paidAmount;

  const handleDelete = () => {
    Alert.alert(
      "حذف المعاملة",
      `هل أنت متأكد من حذف معاملة "${transaction.senderName}"؟\nلا يمكن التراجع عن هذا الإجراء.`,
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteTransaction(id!);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.back();
            } catch (e: any) {
              Alert.alert("خطأ", e.message || "فشل الحذف");
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirm = () => {
    Alert.alert(
      "تأكيد الاستلام",
      `هل تريد تأكيد استلام قيمة ${transaction.senderName} بمبلغ ${formatAmount(transaction.amount)} د.ل؟`,
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "تأكيد الاستلام",
          style: "default",
          onPress: async () => {
            setConfirming(true);
            try {
              await confirmTransaction(id!);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (e: any) {
              Alert.alert("خطأ", e.message || "فشل التأكيد");
            } finally {
              setConfirming(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}>
        <Pressable style={styles.backBtnIcon} onPress={() => router.back()}>
          <ArrowLeft size={22} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle}>تفاصيل المعاملة</Text>
        {canDelete ? (
          <Pressable
            style={styles.deleteIconBtn}
            onPress={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator size="small" color={C.danger} />
            ) : (
              <Trash2 size={20} color={C.danger} />
            )}
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 40) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.statusCard, { backgroundColor: isPending ? C.pendingBg : C.receivedBg }]}>
          <View style={[styles.statusIconCircle, { backgroundColor: isPending ? "#FDE68A" : "#6EE7B7" }]}>
            {isPending
              ? <Clock size={32} color="#92400E" />
              : <CheckCircle size={32} color="#065F46" />}
          </View>
          <Text style={[styles.statusLabel, { color: isPending ? C.warning : C.success }]}>
            {isPending ? "قيمة معلقة" : "تم الاستلام"}
          </Text>
          <Text style={styles.statusAmount}>{formatAmount(transaction.amount)}</Text>
          <Text style={styles.statusCurrency}>دينار ليبي</Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>معلومات المعاملة</Text>

          <DetailRow icon="user" label="صاحب القيمة" value={transaction.senderName} />
          <DetailRow icon="users" label="المستقبلون" value={transaction.recipientName} />
          <DetailRow icon="calendar" label="التاريخ والوقت" value={formatDateTime(transaction.createdAt)} />

          {transaction.notes && (
            <DetailRow icon="file-text" label="الملاحظات" value={transaction.notes} />
          )}
        </View>

        <View style={styles.financialCard}>
          <Text style={styles.sectionTitle}>التفاصيل المالية</Text>

          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>المبلغ الكلي</Text>
            <Text style={[styles.financialValue, { color: C.text }]}>
              {formatAmount(transaction.amount)} <Text style={styles.currency}>د.ل</Text>
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>المبلغ المسدد</Text>
            <Text style={[styles.financialValue, { color: C.success }]}>
              {formatAmount(transaction.paidAmount)} <Text style={styles.currency}>د.ل</Text>
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>المتبقي</Text>
            <Text style={[styles.financialValue, { color: remaining > 0 ? C.danger : C.success }]}>
              {formatAmount(remaining)} <Text style={styles.currency}>د.ل</Text>
            </Text>
          </View>

          {transaction.amount > 0 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBg}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min((transaction.paidAmount / transaction.amount) * 100, 100)}%` as any,
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {Math.round((transaction.paidAmount / transaction.amount) * 100)}% مسدد
              </Text>
            </View>
          )}
        </View>

        {!isPending && (
          <View style={styles.confirmedCard}>
            <Text style={styles.sectionTitle}>معلومات الاستلام</Text>
            <DetailRow icon="user-check" label="تم الاستلام بواسطة" value={transaction.confirmedByName || "—"} />
            {transaction.confirmedAt && (
              <DetailRow icon="calendar" label="تاريخ الاستلام" value={formatDateTime(transaction.confirmedAt)} />
            )}
          </View>
        )}

        {canConfirm && (
          <Pressable
            style={({ pressed }) => [
              styles.confirmBtn,
              pressed && styles.confirmBtnPressed,
              confirming && styles.confirmBtnDisabled,
            ]}
            onPress={handleConfirm}
            disabled={confirming}
          >
            {confirming ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <BadgeCheck size={24} color="#fff" />
                <Text style={styles.confirmBtnText}>تأكيد الاستلام</Text>
              </>
            )}
          </Pressable>
        )}

        {!isPending && (
          <View style={styles.receivedBanner}>
            <BadgeCheck size={20} color={C.success} />
            <Text style={styles.receivedBannerText}>تم تأكيد الاستلام بنجاح</Text>
          </View>
        )}

        <View style={styles.metaInfo}>
          <Text style={styles.metaText}>رقم المعاملة: {id?.substring(0, 12)}...</Text>
          <Text style={styles.metaText}>آخر تحديث: {formatDateTime(transaction.updatedAt)}</Text>
        </View>

        {canDelete && (
          <Pressable
            style={({ pressed }) => [
              styles.deleteBtn,
              pressed && styles.deleteBtnPressed,
              deleting && styles.deleteBtnDisabled,
            ]}
            onPress={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color={C.danger} />
            ) : (
              <>
                <Trash2 size={18} color={C.danger} />
                <Text style={styles.deleteBtnText}>حذف المعاملة</Text>
              </>
            )}
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const DETAIL_ICONS: Record<string, React.ElementType> = {
  user: User,
  users: Users,
  calendar: Calendar,
  "file-text": FileText,
  "user-check": UserCheck,
};

function DetailRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  const IconComponent = DETAIL_ICONS[icon] || User;
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <IconComponent size={16} color={C.textSecondary} />
      </View>
      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  center: { justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 16,
    backgroundColor: C.background,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  backBtnIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.surfaceSecondary, justifyContent: "center", alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: C.text },
  scrollContent: { padding: 20, gap: 16 },
  statusCard: {
    borderRadius: 24, padding: 28, alignItems: "center", gap: 8,
  },
  statusIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: "center", alignItems: "center", marginBottom: 4,
  },
  statusLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  statusAmount: { fontSize: 44, fontFamily: "Inter_700Bold", color: C.text },
  statusCurrency: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.textSecondary },
  detailsCard: {
    backgroundColor: C.surface, borderRadius: 20, padding: 20, gap: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: C.text, marginBottom: 4 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  detailIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: C.surfaceSecondary, justifyContent: "center", alignItems: "center",
  },
  detailContent: { flex: 1 },
  detailLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: C.textSecondary },
  detailValue: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: C.text, marginTop: 2 },
  financialCard: {
    backgroundColor: C.surface, borderRadius: 20, padding: 20, gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  financialRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  financialLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.textSecondary },
  financialValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  currency: { fontSize: 13, fontFamily: "Inter_400Regular" },
  divider: { height: 1, backgroundColor: C.border },
  progressContainer: { gap: 6, marginTop: 4 },
  progressBg: { height: 8, backgroundColor: C.surfaceSecondary, borderRadius: 4 },
  progressFill: { height: 8, backgroundColor: C.success, borderRadius: 4 },
  progressText: { fontSize: 12, fontFamily: "Inter_400Regular", color: C.textSecondary, textAlign: "right" },
  confirmedCard: {
    backgroundColor: "#ECFDF5", borderRadius: 20, padding: 20, gap: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  confirmBtn: {
    backgroundColor: C.success, borderRadius: 18, paddingVertical: 18,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    shadowColor: C.success, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  confirmBtnPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  confirmBtnDisabled: { opacity: 0.7 },
  confirmBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  receivedBanner: {
    backgroundColor: "#D1FAE5", borderRadius: 16, padding: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
  },
  receivedBannerText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: C.success },
  metaInfo: { gap: 4, alignItems: "center" },
  metaText: { fontSize: 11, fontFamily: "Inter_400Regular", color: C.textMuted },
  notFound: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: C.textSecondary },
  backBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: C.tint, borderRadius: 12 },
  backBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  deleteIconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#FEF2F2", justifyContent: "center", alignItems: "center",
  },
  deleteBtn: {
    borderWidth: 1.5, borderColor: C.danger, borderRadius: 16,
    paddingVertical: 16, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: "#FEF2F2",
  },
  deleteBtnPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  deleteBtnDisabled: { opacity: 0.6 },
  deleteBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: C.danger },
});
