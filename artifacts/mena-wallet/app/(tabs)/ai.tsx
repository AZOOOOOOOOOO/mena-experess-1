import { Bot, Camera, ChevronDown, ChevronUp, Image as ImageIcon, Paperclip, Send, Trash2, X, Zap } from "lucide-react-native";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  Image,
  ScrollView,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, useThemeToggle } from "@/context/ThemeContext";
import { useApp, AiMessage } from "@/context/AppContext";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  imageUri?: string;
  id: string;
  isError?: boolean;
}

const QUICK_QUESTIONS = [
  "كم إجمالي القيم المعلقة؟",
  "من استلم آخر قيمة؟",
  "أعطني ملخص اليوم",
  "كم نسبة الاستلام؟",
  "ما القيم غير المسددة؟",
  "قارن هذا الشهر بالسابق",
];

const RATE_LIMIT_MSGS = [
  "rate limit",
  "quota",
  "429",
  "too many requests",
  "capacity",
  "overloaded",
];

function isRateLimitError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return RATE_LIMIT_MSGS.some((k) => lower.includes(k));
}

async function compressImage(uri: string): Promise<string> {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1024 } }],
      { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return `data:image/jpeg;base64,${result.base64}`;
  } catch {
    return uri;
  }
}

export default function AiScreen() {
  const { user, sendAiMessage } = useApp();
  const C = useTheme();
  const { isDark, toggleTheme } = useThemeToggle();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "0",
      role: "assistant",
      text: "مرحباً! أنا Mena AI 🤖\n\nأستطيع مساعدتك في:\n• تحليل المعاملات والتقارير المالية\n• الإجابة على أي سؤال عن القيم\n• تحليل الصور والفواتير والمستندات\n\nاكتب سؤالك أو أرسل صورة للبدء 👇",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showQuick, setShowQuick] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!user) router.replace("/");
  }, [user]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const handleSend = useCallback(async (overrideText?: string) => {
    const text = overrideText ?? inputText;
    if (!text.trim() && !selectedImage) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      text: text.trim(),
      imageUri: selectedImage ?? undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setSelectedImage(null);
    setShowQuick(false);
    setLoading(true);
    scrollToBottom();

    try {
      const historyForApi: AiMessage[] = messages
        .filter((m) => m.id !== "0" && !m.isError)
        .slice(-20)
        .map((m) => ({
          role: m.role,
          content: m.imageUri
            ? [
                { type: "image_url", image_url: { url: m.imageUri } },
                ...(m.text ? [{ type: "text", text: m.text }] : []),
              ]
            : m.text,
        }));

      const newContent: AiMessage["content"] = userMsg.imageUri
        ? [
            { type: "image_url", image_url: { url: userMsg.imageUri } },
            { type: "text", text: userMsg.text || "حلل هذه الصورة وأخبرني بما تراه" },
          ]
        : userMsg.text;

      historyForApi.push({ role: "user", content: newContent });

      const response = await sendAiMessage(historyForApi);

      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: "assistant", text: response },
      ]);
    } catch (e: any) {
      const errMsg = e.message || "تعذر الاتصال";
      const isRateLimit = isRateLimitError(errMsg);

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          text: isRateLimit
            ? "⏳ نقاط الـ API انتهت مؤقتاً\n\nتم استخدام حد الطلبات المجانية. ارجع بعد دقيقة أو دقيقتين وسيعمل تلقائياً.\n\nالنموذج المجاني يحدّ الطلبات كل دقيقة."
            : `⚠️ خطأ: ${errMsg}`,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  }, [inputText, selectedImage, messages, sendAiMessage, scrollToBottom]);

  const pickImageOrDocument = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 1,
      base64: false,
    });

    if (!result.canceled && result.assets[0]) {
      setCompressing(true);
      try {
        const compressed = await compressImage(result.assets[0].uri);
        setSelectedImage(compressed);
      } finally {
        setCompressing(false);
      }
    }
  }, []);

  const handleCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 1,
      base64: false,
    });

    if (!result.canceled && result.assets[0]) {
      setCompressing(true);
      try {
        const compressed = await compressImage(result.assets[0].uri);
        setSelectedImage(compressed);
      } finally {
        setCompressing(false);
      }
    }
  }, []);

  const clearChat = useCallback(() => {
    setMessages([{
      id: "0",
      role: "assistant",
      text: "مرحباً! أنا Mena AI 🤖\n\nأستطيع مساعدتك في:\n• تحليل المعاملات والتقارير المالية\n• الإجابة على أي سؤال عن القيم\n• تحليل الصور والفواتير والمستندات\n\nاكتب سؤالك أو أرسل صورة للبدء 👇",
    }]);
    setInputText("");
    setSelectedImage(null);
    setShowQuick(false);
  }, []);

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";
    const isError = item.isError;
    return (
      <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAi]}>
        {!isUser && (
          <View style={[styles.aiAvatar, { backgroundColor: isError ? C.danger : C.tint }]}>
            {isError ? <Zap size={16} color="#fff" /> : <Bot size={18} color="#fff" />}
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isUser
              ? [styles.userBubble, { backgroundColor: C.tint }]
              : [
                  styles.aiBubble,
                  {
                    backgroundColor: isError ? (C.isDark ? "#450A0A" : "#FFF1F2") : C.surface,
                    borderColor: isError ? C.danger : C.border,
                  },
                ],
          ]}
        >
          {item.imageUri && (
            <Image source={{ uri: item.imageUri }} style={styles.messageImage} resizeMode="cover" />
          )}
          {item.text ? (
            <Text
              style={[
                styles.messageText,
                { color: isUser ? "#fff" : isError ? C.danger : C.text },
              ]}
            >
              {item.text}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
            backgroundColor: C.background,
            borderBottomColor: C.border,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={[styles.aiHeaderAvatar, { backgroundColor: C.tint }]}>
            <Bot size={22} color="#fff" />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: C.text }]}>Mena AI</Text>
            <Text style={[styles.headerSubtitle, { color: loading ? C.warning : C.success }]}>
              {loading ? "● يفكر..." : "● متصل"}
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            onPress={toggleTheme}
            style={[styles.headerBtn, { backgroundColor: C.surfaceSecondary }]}
          >
            <Text style={{ fontSize: 16 }}>{isDark ? "☀️" : "🌙"}</Text>
          </Pressable>
          <Pressable
            onPress={clearChat}
            style={[styles.headerBtn, { backgroundColor: C.surfaceSecondary }]}
          >
            <Trash2 size={18} color={C.textSecondary} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={[styles.messagesList, { paddingBottom: 16 }]}
          onContentSizeChange={scrollToBottom}
          showsVerticalScrollIndicator={false}
        />

        {loading && (
          <View style={[styles.typingRow, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={[styles.aiAvatar, { backgroundColor: C.tint }]}>
              <Bot size={16} color="#fff" />
            </View>
            <ActivityIndicator size="small" color={C.tint} />
            <Text style={[styles.typingText, { color: C.textSecondary }]}>Mena AI يفكر...</Text>
          </View>
        )}

        {(selectedImage || compressing) && (
          <View style={[styles.imagePreviewRow, { backgroundColor: C.surface, borderColor: C.border }]}>
            {compressing ? (
              <>
                <ActivityIndicator size="small" color={C.tint} />
                <Text style={[styles.imagePreviewText, { color: C.textSecondary }]}>جاري ضغط الصورة...</Text>
              </>
            ) : selectedImage ? (
              <>
                <Image source={{ uri: selectedImage }} style={styles.imagePreviewThumb} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.imagePreviewText, { color: C.text }]}>صورة جاهزة للإرسال</Text>
                  <Text style={[styles.imagePreviewSub, { color: C.textMuted }]}>اكتب سؤالك عنها أو أرسل مباشرةً</Text>
                </View>
                <Pressable
                  style={[styles.removeImageBtn, { backgroundColor: C.danger }]}
                  onPress={() => setSelectedImage(null)}
                >
                  <X size={14} color="#fff" />
                </Pressable>
              </>
            ) : null}
          </View>
        )}

        {showQuick && (
          <View style={[styles.quickPanel, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Text style={[styles.quickTitle, { color: C.textSecondary }]}>اقتراحات سريعة:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.quickRow}>
                {QUICK_QUESTIONS.map((q, i) => (
                  <Pressable
                    key={i}
                    style={[styles.quickBtn, { backgroundColor: C.surfaceSecondary, borderColor: C.border }]}
                    onPress={() => {
                      setInputText(q);
                      setShowQuick(false);
                      inputRef.current?.focus();
                    }}
                  >
                    <Text style={[styles.quickBtnText, { color: C.text }]}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: C.background,
              borderTopColor: C.border,
              paddingBottom: insets.bottom + (Platform.OS === "web" ? 20 : 8),
            },
          ]}
        >
          <View style={styles.inputRow}>
            <Pressable
              style={[styles.attachBtn, { backgroundColor: C.surfaceSecondary }]}
              onPress={pickImageOrDocument}
            >
              <ImageIcon size={20} color={C.tint} />
            </Pressable>

            {Platform.OS !== "web" && (
              <Pressable
                style={[styles.attachBtn, { backgroundColor: C.surfaceSecondary }]}
                onPress={handleCamera}
              >
                <Camera size={20} color={C.tint} />
              </Pressable>
            )}

            <Pressable
              style={[
                styles.attachBtn,
                { backgroundColor: showQuick ? (C.isDark ? "#1E3A8A33" : "#EEF2FF") : C.surfaceSecondary },
              ]}
              onPress={() => setShowQuick((s) => !s)}
            >
              {showQuick
                ? <ChevronDown size={20} color={C.tint} />
                : <ChevronUp size={20} color={C.textSecondary} />}
            </Pressable>

            <TextInput
              ref={inputRef}
              style={[
                styles.input,
                {
                  backgroundColor: C.surface,
                  color: C.text,
                  borderColor: inputText ? C.tint : C.border,
                },
              ]}
              value={inputText}
              onChangeText={setInputText}
              placeholder={selectedImage ? "اكتب سؤالك عن الصورة..." : "اكتب رسالتك هنا..."}
              placeholderTextColor={C.textMuted}
              multiline
              maxLength={4000}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
              blurOnSubmit={false}
            />

            <Pressable
              style={[
                styles.sendBtn,
                {
                  backgroundColor:
                    !loading && (inputText.trim() || selectedImage) ? C.tint : C.surfaceSecondary,
                },
              ]}
              onPress={() => handleSend()}
              disabled={loading || (!inputText.trim() && !selectedImage)}
            >
              {loading ? (
                <ActivityIndicator size="small" color={C.tint} />
              ) : (
                <Send
                  size={20}
                  color={!loading && (inputText.trim() || selectedImage) ? "#fff" : C.textMuted}
                />
              )}
            </Pressable>
          </View>

          <Text style={[styles.hint, { color: C.textMuted }]}>
            يمكنك إرسال صور الفواتير والمستندات بأي حجم
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  aiHeaderAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular" },
  headerRight: { flexDirection: "row", gap: 8 },
  headerBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: "center", alignItems: "center" },
  messagesList: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },
  messageRow: { flexDirection: "row", gap: 10 },
  messageRowUser: { justifyContent: "flex-end" },
  messageRowAi: { justifyContent: "flex-start" },
  aiAvatar: { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center", alignSelf: "flex-end" },
  messageBubble: { borderRadius: 18, padding: 12, gap: 8, maxWidth: "82%" },
  userBubble: {},
  aiBubble: { borderWidth: 1 },
  messageImage: { width: 200, height: 150, borderRadius: 12 },
  messageText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  typingRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 16, marginBottom: 8, padding: 12,
    borderRadius: 16, borderWidth: 1,
  },
  typingText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  imagePreviewRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 16, marginBottom: 6, padding: 10,
    borderRadius: 14, borderWidth: 1,
  },
  imagePreviewThumb: { width: 50, height: 50, borderRadius: 10 },
  imagePreviewText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  imagePreviewSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  removeImageBtn: { width: 24, height: 24, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  quickPanel: {
    marginHorizontal: 16, marginBottom: 6, padding: 10,
    borderRadius: 14, borderWidth: 1, gap: 8,
  },
  quickTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  quickRow: { flexDirection: "row", gap: 8 },
  quickBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  quickBtnText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  inputBar: {
    paddingHorizontal: 12, paddingTop: 8, borderTopWidth: 1, gap: 6,
  },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  attachBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", marginBottom: 2 },
  input: {
    flex: 1, borderWidth: 1.5, borderRadius: 22,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    fontSize: 14, fontFamily: "Inter_400Regular",
    maxHeight: 120, minHeight: 44,
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginBottom: 2 },
  hint: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", paddingBottom: 2 },
});
