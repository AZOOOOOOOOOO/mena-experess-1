import { Eye, EyeOff, ShieldCheck } from "lucide-react-native";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import Colors from "@/constants/colors";

const C = Colors.light;

export default function LoginScreen() {
  const { user, isLoading, login } = useApp();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const insets = useSafeAreaInsets();
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user && !isLoading) {
      router.replace("/(tabs)");
    }
  }, [user, isLoading]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={C.tint} />
      </View>
    );
  }

  if (user) return null;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    if (!pin.trim()) {
      setError("أدخل الرمز السري");
      shake();
      return;
    }
    setLoading(true);
    setError("");
    try {
      await login(pin.trim());
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e.message || "رمز خاطئ");
      shake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
      ]}
    >
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.logoContainer}>
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={styles.appName}>MENA WALLET</Text>
          <Text style={styles.tagline}>خدمات الشحن والتسوق الإلكتروني</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.lockIcon}>
            <ShieldCheck size={32} color={C.tint} />
          </View>
          <Text style={styles.cardTitle}>تسجيل الدخول</Text>
          <Text style={styles.cardSubtitle}>أدخل رمزك السري الخاص</Text>

          <Animated.View
            style={[
              styles.inputContainer,
              error ? styles.inputError : null,
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            <TextInput
              style={styles.input}
              value={pin}
              onChangeText={(t) => {
                setPin(t);
                setError("");
              }}
              placeholder="الرمز السري"
              placeholderTextColor={C.textMuted}
              secureTextEntry={!showPin}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              textAlign="center"
            />
            <Pressable
              onPress={() => setShowPin((s) => !s)}
              style={styles.eyeBtn}
            >
              {showPin
                ? <EyeOff size={20} color={C.textSecondary} />
                : <Eye size={20} color={C.textSecondary} />}
            </Pressable>
          </Animated.View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            style={({ pressed }) => [
              styles.loginBtn,
              pressed && styles.loginBtnPressed,
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginBtnText}>دخول</Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.footer}>
          © 2025 MENA Express جميع الحقوق محفوظة
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.background,
  },
  container: {
    flex: 1,
    backgroundColor: C.background,
    justifyContent: "center",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 32,
  },
  logoContainer: {
    alignItems: "center",
    gap: 8,
  },
  logoImage: {
    width: 100,
    height: 100,
    borderRadius: 24,
  },
  appName: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: C.tint,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  lockIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  cardSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    textAlign: "center",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: 14,
    backgroundColor: C.surfaceSecondary,
    overflow: "hidden",
  },
  inputError: {
    borderColor: C.danger,
  },
  input: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    letterSpacing: 3,
    textAlign: "center",
  },
  eyeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: C.danger,
    textAlign: "center",
  },
  loginBtn: {
    width: "100%",
    backgroundColor: C.tint,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  loginBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  loginBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: 1,
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.textMuted,
  },
});
