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

import { useTheme } from "@/context/ThemeContext";
import { useApp, FinancialReport } from "@/context/AppContext";

type Period = "week" | "month" | "year" | "all";

function formatAmount(amount: number): string {
  return amount.toLocaleString("ar-LY", { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

export default function ReportsScreen() {
  const { user, getFinancialReport } = useApp();
  const C = useTheme();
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
      style={[styles.container, { backgroundColor: C.background }]}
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
      <Text style={[styles.headerTitle, { color: C.text }]}>التقرير المالي</Text>

      <View style={[styles.periodSelector, { backgroundColor: C.surfaceSecondary }]}>
        {periods.map((p) => (
          <Pressable
            key={p.key}
            style={[
              styles.periodBtn,
              period === p.key && [styles.periodBtnActive, { backgroundColor: C.surface }],
            ]}
            onPress={() => setPeriod(p.key)}
          >
            <Text style={[
              styles.periodBtnText,
              { color: C.textSecondary },
              period === p.key && { fontFamily: "Inter_700Bold", color: C.tint },
            ]}>
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={C.tint} />
      ) : report ? (
        <>
          <View style={[styles.mainCard, { backgroundColor: C.tint, shadowColor: C.tint }]}>
            <Text style={styles.mainCardLabel}>إجمالي القيم</Text>
            <Text style={styles.mainCardAmount}>{formatAmount(report.totalAmount)}</Text>
            <Text style={styles.mainCardCurrency}>دينار ليبي</Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: C.isDark ? "#2D1B0E" : "#FFFBEB" }]}>
              <Clock size={20} color={C.warning} />
              <Text style={[styles.statBoxLabel, { color: C.textSecondary }]}>معلقة</Text>
              <Text style={[styles.statBoxAmount, { color: C.warning }]}>{formatAmount(report.totalPending)}</Text>
              <Text style={[styles.statBoxCurrency, { color: C.textSecondary }]}>د.ل</Text>
              <Text style={[styles.statBoxCount, { color: C.textMuted }]}>{report.pendingCount} معاملة</Text>
            </View>

            <View style={[styles.statBox, { backgroundColor: C.isDark ? "#052E16" : "#ECFDF5" }]}>
              <CheckCircle size={20} color={C.success} />
              <Text style={[styles.statBoxLabel, { color: C.textSecondary }]}>مستلمة</Text>
              <Text style={[styles.statBoxAmount, { color: C.success }]}>{formatAmount(report.totalReceived)}</Text>
              <Text style={[styles.statBoxCurrency, { color: C.textSecondary }]}>د.ل</Text>
              <Text style={[styles.statBoxCount, { color: C.textMuted }]}>{report.receivedCount} معاملة</Text>
            </View>

            <View style={[styles.statBox, { backgroundColor: C.isDark ? "#1e3a8a22" : "#EFF6FF" }]}>
              <BadgeDollarSign size={20} color={C.tint} />
              <Text style={[styles.statBoxLabel, { color: C.textSecondary }]}>المسدد</Text>
              <Text style={[styles.statBoxAmount, { color: C.tint }]}>{formatAmount(report.totalPaid)}</Text>
              <Text style={[styles.statBoxCurrency, { color: C.textSecondary }]}>د.ل</Text>
              <Text style={[styles.statBoxCount, { color: C.textMuted }]}>إجمالي المدفوع</Text>
            </View>

            <View style={[styles.statBox, { backgroundColor: C.isDark ? "#450A0A" : "#FFF1F2" }]}>
              <CircleX size={20} color={C.danger} />
              <Text style={[styles.statBoxLabel, { color: C.textSecondary }]}>المتبقي</Text>
              <Text style={[styles.statBoxAmount, { color: C.danger }]}>{formatAmount(report.totalAmount - report.totalPaid)}</Text>
              <Text style={[styles.statBoxCurrency, { color: C.textSecondary }]}>د.ل</Text>
              <Text style={[styles.statBoxCount, { color: C.textMuted }]}>غير مسدد</Text>
            </View>
          </View>

          {report.transactionsByPeriod.length > 0 && (
            <View style={[styles.chartCard, { backgroundColor: C.surface }]}>
              <Text style={[styles.chartTitle, { color: C.text }]}>المعاملات بالفترة</Text>
              <View style={styles.chart}>
                {report.transactionsByPeriod.map((item, idx) => {
                  const barHeight = maxBarAmount > 0 ? (item.amount / maxBarAmount) * 120 : 4;
                  return (
                    <View key={idx} style={styles.barContainer}>
                      <Text style={[styles.barAmount, { color: C.textSecondary }]}>{item.count}</Text>
                      <View style={[styles.bar, { height: Math.max(barHeight, 4), backgroundColor: C.tint }]} />
                      <Text style={[styles.barLabel, { color: C.textSecondary }]}>{item.period.substring(5)}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View style={[styles.summaryCard, { backgroundColor: C.surface }]}>
            <Text style={[styles.summaryTitle, { color: C.text }]}>ملخص</Text>
            <View style={[styles.summaryRow, { borderBottomColor: C.border }]}>
              <Text style={[styles.summaryLabel, { color: C.textSecondary }]}>إجمالي المعاملات</Text>
              <Text style={[styles.summaryValue, { color: C.text }]}>{report.pendingCount + report.receivedCount}</Text>
            </View>
            <View style={[styles.summaryRow, { borderBottomColor: C.border }]}>
              <Text style={[styles.summaryLabel, { color: C.textSecondary }]}>نسبة الاستلام</Text>
              <Text style={[styles.summaryValue, { color: C.text }]}>
                {report.pendingCount + report.receivedCount > 0
                  ? Math.round((report.receivedCount / (report.pendingCount + report.receivedCount)) * 100)
                  : 0}%
              </Text>
            </View>
            <View style={[styles.summaryRow, { borderBottomColor: C.border }]}>
              <Text style={[styles.summaryLabel, { color: C.textSecondary }]}>نسبة السداد</Text>
              <Text style={[styles.summaryValue, { color: C.text }]}>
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
  container: { flex: 1 },
  contentContainer: { paddingHorizontal: 20, gap: 20 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  periodSelector: { flexDirection: "row", borderRadius: 14, padding: 4, gap: 4 },
  periodBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 10 },
  periodBtnActive: { shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  periodBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  mainCard: { borderRadius: 24, padding: 28, alignItems: "center", gap: 4, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
  mainCardLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  mainCardAmount: { fontSize: 44, fontFamily: "Inter_700Bold", color: "#fff" },
  mainCardCurrency: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statBox: { width: "47%", borderRadius: 18, padding: 16, gap: 4, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  statBoxLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 4 },
  statBoxAmount: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statBoxCurrency: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statBoxCount: { fontSize: 11, fontFamily: "Inter_400Regular" },
  chartCard: { borderRadius: 20, padding: 20, gap: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  chartTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  chart: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", height: 150 },
  barContainer: { alignItems: "center", gap: 4, flex: 1 },
  barAmount: { fontSize: 10, fontFamily: "Inter_500Medium" },
  bar: { width: 28, borderRadius: 6, minHeight: 4 },
  barLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  summaryCard: { borderRadius: 20, padding: 20, gap: 12, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  summaryTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1 },
  summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  summaryValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
