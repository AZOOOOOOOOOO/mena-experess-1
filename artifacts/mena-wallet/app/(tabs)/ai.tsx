import { Bot, Camera, Image as ImageIcon, Send, Trash2, X } from "lucide-react-native";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/context/ThemeContext";
import { useApp, AiMessage } from "@/context/AppContext";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  imageUri?: string;
  id: string;
}

const QUICK_QUESTIONS = [
  "كم إجمالي القيم المعلقة؟",
  "من استلم آخر قيمة؟",
  "أعطني ملخص المعاملات",
  "كم نسبة الاستلام؟",
  "ما المعاملات غير المسددة؟",
];

export default function AiScreen() {
  const { user, sendAiMessage } = useApp();
  const C = useTheme();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "0",
      role: "assistant",
      text: "مرحباً! أنا Mena AI، مساعدك الذكي لإدارة قيم MENA Express.\n\nأستطيع:\n• الإجابة على أسئلة عن المعاملات والتقارير\n• تحليل الصور والمستندات والفواتير\n• تقديم تحليل مالي شامل\n\nكيف يمكنني مساعدتك؟",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!user) router.replace("/");
  }, [user]);

  const handleSend = useCallback(async () => {
    if (!inputText.trim() && !selectedImage) return;

    const userMsgId = Date.now().toString();
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: "user",
      text: inputText.trim(),
      imageUri: selectedImage ?? undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setSelectedImage(null);
    setLoading(true);

    try {
      const apiMessages: AiMessage[] = messages
        .filter((m) => m.id !== "0")
        .map((m) => ({
          role: m.role,
          content: m.imageUri
            ? [
                { type: "image_url", image_url: { url: m.imageUri } },
                ...(m.text ? [{ type: "text", text: m.text }] : []),
              ]
            : m.text,
        }));

      const newUserContent: AiMessage["content"] = userMsg.imageUri
        ? [
            { type: "image_url", image_url: { url: userMsg.imageUri } },
            ...(userMsg.text ? [{ type: "text", text: userMsg.text }] : [{ type: "text", text: "حلل هذه الصورة" }]),
          ]
        : userMsg.text;

      apiMessages.push({ role: "user", content: newUserContent });

      const response = await sendAiMessage(apiMessages);

      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: "assistant", text: response },
      ]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          text: `⚠️ حدث خطأ: ${e.message || "تعذر الاتصال بالذكاء الاصطناعي"}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [inputText, selectedImage, messages, sendAiMessage]);

  const handleImagePick = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const base64Uri = `data:image/jpeg;base64,${asset.base64}`;
      setSelectedImage(base64Uri);
    }
  }, []);

  const handleCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const base64Uri = `data:image/jpeg;base64,${asset.base64}`;
      setSelectedImage(base64Uri);
    }
  }, []);

  const clearChat = useCallback(() => {
    setMessages([{
      id: "0",
      role: "assistant",
      text: "مرحباً! أنا Mena AI، مساعدك الذكي لإدارة قيم MENA Express.\n\nأستطيع:\n• الإجابة على أسئلة عن المعاملات والتقارير\n• تحليل الصور والمستندات والفواتير\n• تقديم تحليل مالي شامل\n\nكيف يمكنني مساعدتك؟",
    }]);
  }, []);

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";
    return (
      <View
        style={[
          styles.messageRow,
          isUser ? styles.messageRowUser : styles.messageRowAi,
        ]}
      >
        {!isUser && (
          <View style={[styles.aiAvatar, { backgroundColor: C.tint }]}>
            <Bot size={18} color="#fff" />
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isUser
              ? [styles.userBubble, { backgroundColor: C.tint }]
              : [styles.aiBubble, { backgroundColor: C.surface, borderColor: C.border }],
            { maxWidth: "80%" },
          ]}
        >
          {item.imageUri && (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.messageImage}
              resizeMode="cover"
            />
          )}
          {item.text ? (
            <Text
              style={[
                styles.messageText,
                { color: isUser ? "#fff" : C.text },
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
            <Text style={[styles.headerSubtitle, { color: C.success }]}>● متصل</Text>
          </View>
        </View>
        <Pressable onPress={clearChat} style={[styles.clearBtn, { backgroundColor: C.surfaceSecondary }]}>
          <Trash2 size={18} color={C.textSecondary} />
        </Pressable>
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
          contentContainerStyle={[
            styles.messagesList,
            { paddingBottom: 16 },
          ]}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            messages.length === 1 ? (
              <View style={styles.quickQuestions}>
                <Text style={[styles.quickTitle, { color: C.textSecondary }]}>أسئلة سريعة:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.quickRow}>
                    {QUICK_QUESTIONS.map((q, i) => (
                      <Pressable
                        key={i}
                        style={[styles.quickBtn, { backgroundColor: C.surface, borderColor: C.border }]}
                        onPress={() => setInputText(q)}
                      >
                        <Text style={[styles.quickBtnText, { color: C.text }]}>{q}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : null
          }
        />

        {loading && (
          <View style={[styles.typingIndicator, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={[styles.aiAvatar, { backgroundColor: C.tint }]}>
              <Bot size={16} color="#fff" />
            </View>
            <ActivityIndicator size="small" color={C.tint} />
            <Text style={[styles.typingText, { color: C.textSecondary }]}>يكتب...</Text>
          </View>
        )}

        {selectedImage && (
          <View style={[styles.selectedImageContainer, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Image source={{ uri: selectedImage }} style={styles.selectedImagePreview} />
            <Pressable
              style={[styles.removeImageBtn, { backgroundColor: C.danger }]}
              onPress={() => setSelectedImage(null)}
            >
              <X size={14} color="#fff" />
            </Pressable>
            <Text style={[styles.selectedImageText, { color: C.textSecondary }]}>صورة مرفقة</Text>
          </View>
        )}

        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: C.background,
              borderTopColor: C.border,
              paddingBottom: insets.bottom + (Platform.OS === "web" ? 20 : 8),
            },
          ]}
        >
          <Pressable
            style={[styles.attachBtn, { backgroundColor: C.surfaceSecondary }]}
            onPress={handleImagePick}
          >
            <ImageIcon size={20} color={C.textSecondary} />
          </Pressable>
          {Platform.OS !== "web" && (
            <Pressable
              style={[styles.attachBtn, { backgroundColor: C.surfaceSecondary }]}
              onPress={handleCamera}
            >
              <Camera size={20} color={C.textSecondary} />
            </Pressable>
          )}
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: C.surface,
                color: C.text,
                borderColor: C.border,
              },
            ]}
            value={inputText}
            onChangeText={setInputText}
            placeholder="اسأل عن القيم، الإحصائيات، أو أرسل صورة..."
            placeholderTextColor={C.textMuted}
            multiline
            maxLength={2000}
            returnKeyType="send"
          />
          <Pressable
            style={[
              styles.sendBtn,
              {
                backgroundColor: inputText.trim() || selectedImage ? C.tint : C.surfaceSecondary,
              },
            ]}
            onPress={handleSend}
            disabled={loading || (!inputText.trim() && !selectedImage)}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Send size={20} color={inputText.trim() || selectedImage ? "#fff" : C.textMuted} />
            )}
          </Pressable>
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
  clearBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center" },
  messagesList: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },
  messageRow: { flexDirection: "row", gap: 10 },
  messageRowUser: { justifyContent: "flex-end" },
  messageRowAi: { justifyContent: "flex-start" },
  aiAvatar: { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center", alignSelf: "flex-end" },
  messageBubble: { borderRadius: 18, padding: 12, gap: 8 },
  userBubble: {},
  aiBubble: { borderWidth: 1 },
  messageImage: { width: 200, height: 150, borderRadius: 12 },
  messageText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  typingIndicator: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 16, marginBottom: 8, padding: 12,
    borderRadius: 16, borderWidth: 1,
  },
  typingText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  quickQuestions: { gap: 10, marginBottom: 16 },
  quickTitle: { fontSize: 13, fontFamily: "Inter_500Medium", marginLeft: 4 },
  quickRow: { flexDirection: "row", gap: 8 },
  quickBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  quickBtnText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  selectedImageContainer: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 16, marginBottom: 8, padding: 10,
    borderRadius: 12, borderWidth: 1,
  },
  selectedImagePreview: { width: 48, height: 48, borderRadius: 8 },
  removeImageBtn: { width: 22, height: 22, borderRadius: 11, justifyContent: "center", alignItems: "center" },
  selectedImageText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  inputContainer: {
    flexDirection: "row", alignItems: "flex-end", gap: 8,
    paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1,
  },
  attachBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", marginBottom: 2 },
  input: {
    flex: 1, borderWidth: 1, borderRadius: 22,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    fontSize: 14, fontFamily: "Inter_400Regular",
    maxHeight: 100, minHeight: 42,
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginBottom: 2 },
});
