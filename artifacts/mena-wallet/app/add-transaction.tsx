import { AlertCircle, CheckCircle, Send, Users, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";

const C = Colors.light;

export default function AddTransactionScreen() {
  const { user, createTransaction } = useApp();
  const insets = useSafeAreaInsets();
  const [senderName, setSenderName] = useState("");
  const [amount, setAmount] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const slideAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!user || user.role !== "sender") {
      router.replace("/");
      return;
    }
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [user]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!senderName.trim()) newErrors.senderName = "اسم صاحب القيمة مطلوب";
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      newErrors.amount = "المبلغ يجب أن يكون رقماً موجباً";
    }
    if (paidAmount && (isNaN(Number(paidAmount)) || Number(paidAmount) < 0)) {
      newErrors.paidAmount = "مبلغ السداد غير صحيح";
    }
    if (paidAmount && Number(paidAmount) > Number(amount)) {
      newErrors.paidAmount = "مبلغ السداد لا يمكن أن يتجاوز المبلغ الكلي";
    }
    return newErrors;
  };

  const handleSubmit = async () => {
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setLoading(true);
    try {
      await createTransaction({
        senderName: senderName.trim(),
        amount: Number(amount),
        paidAmount: Number(paidAmount || 0),
        notes: notes.trim() || undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e: any) {
      setErrors({ general: e.message || "حدث خطأ" });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== "sender") return null;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 20) }]}>
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <X size={22} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle}>إضافة قيمة جديدة</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.formContainer,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <View style={styles.recipientBanner}>
              <Users size={24} color={C.tint} />
              <View style={{ flex: 1 }}>
                <Text style={styles.recipientLabel}>المستقبلون (تلقائي)</Text>
                <Text style={styles.recipientNames}>سلوان عباس و ريان عباس و أنس جميل</Text>
              </View>
              <CheckCircle size={20} color={C.success} />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>اسم صاحب القيمة <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={[styles.input, errors.senderName && styles.inputError]}
                value={senderName}
                onChangeText={(t) => { setSenderName(t); setErrors((e) => ({ ...e, senderName: "" })); }}
                placeholder="أدخل الاسم"
                placeholderTextColor={C.textMuted}
                textAlign="right"
              />
              {errors.senderName ? <Text style={styles.errorText}>{errors.senderName}</Text> : null}
            </View>

            <View style={styles.row}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>المبلغ الكلي (د.ل) <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={[styles.input, errors.amount && styles.inputError]}
                  value={amount}
                  onChangeText={(t) => { setAmount(t); setErrors((e) => ({ ...e, amount: "" })); }}
                  placeholder="0.000"
                  placeholderTextColor={C.textMuted}
                  keyboardType="decimal-pad"
                  textAlign="center"
                />
                {errors.amount ? <Text style={styles.errorText}>{errors.amount}</Text> : null}
              </View>

              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>المبلغ المسدد (د.ل)</Text>
                <TextInput
                  style={[styles.input, errors.paidAmount && styles.inputError]}
                  value={paidAmount}
                  onChangeText={(t) => { setPaidAmount(t); setErrors((e) => ({ ...e, paidAmount: "" })); }}
                  placeholder="0.000"
                  placeholderTextColor={C.textMuted}
                  keyboardType="decimal-pad"
                  textAlign="center"
                />
                {errors.paidAmount ? <Text style={styles.errorText}>{errors.paidAmount}</Text> : null}
              </View>
            </View>

            {amount && paidAmount && Number(paidAmount) >= 0 && (
              <View style={styles.remainingBanner}>
                <Text style={styles.remainingLabel}>المتبقي: </Text>
                <Text style={styles.remainingAmount}>
                  {(Number(amount) - Number(paidAmount || 0)).toLocaleString("ar-LY", { minimumFractionDigits: 0, maximumFractionDigits: 3 })} د.ل
                </Text>
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>ملاحظات (اختياري)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={notes}
                onChangeText={setNotes}
                placeholder="أي معلومات إضافية..."
                placeholderTextColor={C.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                textAlign="right"
              />
            </View>

            {errors.general ? (
              <View style={styles.generalError}>
                <AlertCircle size={16} color={C.danger} />
                <Text style={styles.generalErrorText}>{errors.general}</Text>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                pressed && styles.submitBtnPressed,
                loading && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Send size={20} color="#fff" />
                  <Text style={styles.submitBtnText}>إرسال القيمة</Text>
                </>
              )}
            </Pressable>

            <Text style={styles.disclaimer}>
              سيتم إرسال إشعار لسلوان وريان وأنس فور إضافة القيمة
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 16,
    backgroundColor: C.background,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  closeBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.surfaceSecondary, justifyContent: "center", alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: C.text },
  scrollContent: { padding: 20, gap: 20 },
  formContainer: { gap: 20 },
  recipientBanner: {
    backgroundColor: "#EEF2FF", borderRadius: 16, padding: 16,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  recipientLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: C.textSecondary },
  recipientNames: { fontSize: 15, fontFamily: "Inter_700Bold", color: C.tint },
  field: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: C.text },
  required: { color: C.danger },
  input: {
    borderWidth: 1.5, borderColor: C.border, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_400Regular", color: C.text,
    backgroundColor: C.surface,
  },
  inputError: { borderColor: C.danger },
  textArea: { minHeight: 90, paddingTop: 12 },
  errorText: { fontSize: 12, fontFamily: "Inter_400Regular", color: C.danger },
  row: { flexDirection: "row", gap: 12 },
  remainingBanner: {
    backgroundColor: "#F0FDF4", borderRadius: 12, padding: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "center",
  },
  remainingLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: C.textSecondary },
  remainingAmount: { fontSize: 18, fontFamily: "Inter_700Bold", color: C.success },
  generalError: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#FEF2F2", borderRadius: 12, padding: 14,
  },
  generalErrorText: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.danger },
  submitBtn: {
    backgroundColor: C.tint, borderRadius: 16, paddingVertical: 18,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    shadowColor: C.tint, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  submitBtnPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  disclaimer: {
    textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular",
    color: C.textMuted, lineHeight: 18,
  },
});
