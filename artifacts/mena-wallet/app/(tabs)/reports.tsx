import { BadgeDollarSign, CheckCircle, CircleX, Clock } from "lucide-react-native";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { useApp, FinancialReport } from "@/context/AppContext";

const C = Colors.light;

type Period = "week" | "month" | "year" | "all";

function formatAmount(amount: number): string {
  return amount.toLocaleString("ar-LY", { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

export default function ReportsScreen() {
  const { user, getFinancialReport, transactions } = useApp();
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>("month");
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!user) router.replace("/");
  }, [user]);

  const loadReport = useCallback(async () => {
    try {
      const data = await getFinancialReport(period);
      setReport(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [period, getFinancialReport]);

  useEffect(() => {
    setLoading(true);
    loadReport();
  }, [period]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReport();
    setRefreshing(false);
  };

  const periods: { key: Period; label: string }[] = [
    { key: "week", label: "أسبوع" },
    { key: "month", label: "شهر" },
    { key: "year", label: "سنة" },
    { key: "all", label: "الكل" },
  ];

  const maxBarAmount = report?.transactionsByPeriod?.length
    ? Math.max(...report.transactionsByPeriod.map((p) => p.amount))
    : 1;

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
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.tint} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.headerTitle}>التقرير المالي</Text>

      <View style={styles.periodSelector}>
        {periods.map((p) => (
          <Pressable
            key={p.key}
            style={[styles.periodBtn, period === p.key && styles.periodBtnActive]}
            onPress={() => setPeriod(p.key)}
          >
            <Text style={[styles.periodBtnText, period === p.key && styles.periodBtnTextActive]}>
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={C.tint} />
      ) : report ? (
        <>
          <View style={styles.mainCard}>
            <Text style={styles.mainCardLabel}>إجمالي القيم</Text>
            <Text style={styles.mainCardAmount}>{formatAmount(report.totalAmount)}</Text>
            <Text style={styles.mainCardCurrency}>دينار ليبي</Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: "#FFFBEB" }]}>
              <Clock size={20} color={C.warning} />
              <Text style={styles.statBoxLabel}>معلقة</Text>
              <Text style={[styles.statBoxAmount, { color: C.warning }]}>
                {formatAmount(report.totalPending)}
              </Text>
              <Text style={styles.statBoxCurrency}>د.ل</Text>
              <Text style={styles.statBoxCount}>{report.pendingCount} معاملة</Text>
            </View>

            <View style={[styles.statBox, { backgroundColor: "#ECFDF5" }]}>
              <CheckCircle size={20} color={C.success} />
              <Text style={styles.statBoxLabel}>مستلمة</Text>
              <Text style={[styles.statBoxAmount, { color: C.success }]}>
                {formatAmount(report.totalReceived)}
              </Text>
              <Text style={styles.statBoxCurrency}>د.ل</Text>
              <Text style={styles.statBoxCount}>{report.receivedCount} معاملة</Text>
            </View>

            <View style={[styles.statBox, { backgroundColor: "#EFF6FF" }]}>
              <BadgeDollarSign size={20} color={C.tint} />
              <Text style={styles.statBoxLabel}>المسدد</Text>
              <Text style={[styles.statBoxAmount, { color: C.tint }]}>
                {formatAmount(report.totalPaid)}
              </Text>
              <Text style={styles.statBoxCurrency}>د.ل</Text>
              <Text style={styles.statBoxCount}>إجمالي المدفوع</Text>
            </View>

            <View style={[styles.statBox, { backgroundColor: "#FFF1F2" }]}>
              <CircleX size={20} color={C.danger} />
              <Text style={styles.statBoxLabel}>المتبقي</Text>
              <Text style={[styles.statBoxAmount, { color: C.danger }]}>
                {formatAmount(report.totalAmount - report.totalPaid)}
              </Text>
              <Text style={styles.statBoxCurrency}>د.ل</Text>
              <Text style={styles.statBoxCount}>غير مسدد</Text>
            </View>
          </View>

          {report.transactionsByPeriod.length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>المعاملات بالفترة</Text>
              <View style={styles.chart}>
                {report.transactionsByPeriod.map((item, idx) => {
                  const barHeight = maxBarAmount > 0 ? (item.amount / maxBarAmount) * 120 : 4;
                  return (
                    <View key={idx} style={styles.barContainer}>
                      <Text style={styles.barAmount}>{item.count}</Text>
                      <View style={[styles.bar, { height: Math.max(barHeight, 4) }]} />
                      <Text style={styles.barLabel}>
                        {item.period.substring(5)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>ملخص</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>إجمالي المعاملات</Text>
              <Text style={styles.summaryValue}>{report.pendingCount + report.receivedCount}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>نسبة الاستلام</Text>
              <Text style={styles.summaryValue}>
                {report.pendingCount + report.receivedCount > 0
                  ? Math.round((report.receivedCount / (report.pendingCount + report.receivedCount)) * 100)
                  : 0}%
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>نسبة السداد</Text>
              <Text style={styles.summaryValue}>
                {report.totalAmount > 0
                  ? Math.round((report.totalPaid / report.totalAmount) * 100)
                  : 0}%
              </Text>
            </View>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  contentContainer: { paddingHorizontal: 20, gap: 20 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: C.text },
  periodSelector: {
    flexDirection: "row", backgroundColor: C.surfaceSecondary,
    borderRadius: 14, padding: 4, gap: 4,
  },
  periodBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 10 },
  periodBtnActive: {
    backgroundColor: C.surface,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
  },
  periodBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", color: C.textSecondary },
  periodBtnTextActive: { fontFamily: "Inter_700Bold", color: C.tint },
  mainCard: {
    backgroundColor: C.tint, borderRadius: 24, padding: 28, alignItems: "center", gap: 4,
    shadowColor: C.tint, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
  },
  mainCardLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  mainCardAmount: { fontSize: 44, fontFamily: "Inter_700Bold", color: "#fff" },
  mainCardCurrency: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statBox: {
    width: "47%", borderRadius: 18, padding: 16, gap: 4,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  statBoxLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: C.textSecondary, marginTop: 4 },
  statBoxAmount: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statBoxCurrency: { fontSize: 11, fontFamily: "Inter_400Regular", color: C.textSecondary },
  statBoxCount: { fontSize: 11, fontFamily: "Inter_400Regular", color: C.textMuted },
  chartCard: {
    backgroundColor: C.surface, borderRadius: 20, padding: 20, gap: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  chartTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: C.text },
  chart: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", height: 150 },
  barContainer: { alignItems: "center", gap: 4, flex: 1 },
  barAmount: { fontSize: 10, fontFamily: "Inter_500Medium", color: C.textSecondary },
  bar: {
    width: 28, backgroundColor: C.tint, borderRadius: 6,
    minHeight: 4,
  },
  barLabel: { fontSize: 10, fontFamily: "Inter_400Regular", color: C.textSecondary },
  summaryCard: {
    backgroundColor: C.surface, borderRadius: 20, padding: 20, gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  summaryTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: C.text },
  summaryRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.textSecondary },
  summaryValue: { fontSize: 16, fontFamily: "Inter_700Bold", color: C.text },
});
