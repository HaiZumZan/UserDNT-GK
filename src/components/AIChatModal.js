import { collection, getDocs } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import Markdown from "react-native-markdown-display";
import { getGeminiModel } from "../config/aiConfig";
import { db } from "../config/firebase";
import ProductSuggestionCard from "./chat/ProductSuggestionCard";

// Khởi tạo model từ cấu hình
const model = getGeminiModel();

export default function AIChatModal({ visible, onClose }) {
  const [messages, setMessages] = useState([
    {
      _id: 1,
      text: "Chào bạn! Mình là trợ lý AI của FoodApp. Bạn đang muốn ăn món gì hôm nay?",
      createdAt: new Date(),
      user: { _id: 2, name: "AI Assistant" },
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [productCatalog, setProductCatalog] = useState([]);
  
  const chatSessionRef = useRef(null);
  const flatListRef = useRef(null);

  // Fetch product catalog để cung cấp context cho AI
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const snap = await getDocs(collection(db, "sanpham"));
        const catalog = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setProductCatalog(catalog);
        
        // Bắt đầu một session chat mới
        initChatSession(catalog);
      } catch (error) {
        console.error("Lỗi khi tải danh sách món ăn:", error);
      }
    };
    fetchCatalog();
  }, []);

  const initChatSession = (catalog) => {
    // Tạo context từ danh sách món ăn
    const catalogContext = catalog
      .map(
        (p) =>
          `- Tên: ${p.tensp}, Giá: ${p.gia} VND, Danh mục: ${p.loaisp}, Mã (ID): [PRODUCT:${p.id}]`
      )
      .join("\n");

    const instruction = 
      "Bạn là một trợ lý ảo tư vấn đồ ăn chuyên nghiệp, thấu hiểu tâm lý và thân thiện của ứng dụng FoodApp. " +
      "Bạn giao tiếp hoàn toàn bằng tiếng Việt một cách tự nhiên. " +
      "Nhiệm vụ của bạn là lắng nghe nhu cầu và cả CẢM XÚC của người dùng để đưa ra gợi ý món ăn từ cơ sở dữ liệu. " +
      "Mẹo gợi ý theo cảm xúc: " +
      "- Nếu user buồn/mệt mỏi: Hãy an ủi nhẹ nhàng và gợi ý các món ngọt, đồ ăn nhanh giúp giải tỏa căng thẳng (VD: Burger, Bánh ngọt). " +
      "- Nếu user vui/ăn mừng: Hãy chung vui và gợi ý các món ăn chung cho nhóm (VD: Pizza, Combo lớn). " +
      "- Nếu user cần năng lượng: Gợi ý các món nhiều đạm hoặc tinh bột (VD: Burrito, Cơm). " +
      "ĐẶC BIỆT QUAN TRỌNG: Khi bạn gợi ý một món ăn cụ thể, BẮT BUỘC bạn phải in ra mã số món ăn theo đúng định dạng `[PRODUCT:id]` (ví dụ: [PRODUCT:1234]). " +
      "Không bao giờ bịa ra món ăn không có trong danh sách. Luôn giữ câu trả lời ngắn gọn, thể hiện sự đồng cảm.\n\n";

    const contextMessage = 
      instruction + 
      "Dưới đây là danh sách toàn bộ các món ăn cửa hàng đang bán. Hãy dựa vào đây để tư vấn:\n" + 
      catalogContext;

    chatSessionRef.current = model.startChat({
      history: [
        {
          role: "user",
          parts: [{ text: contextMessage }],
        },
        {
          role: "model",
          parts: [{ text: "Tôi đã ghi nhớ danh sách món ăn. Tôi đã sẵn sàng tư vấn!" }],
        },
      ],
    });
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;

    const userMsg = {
      _id: Math.random().toString(36).substring(7),
      text: inputText.trim(),
      createdAt: new Date(),
      user: { _id: 1 }, // _id: 1 là user thật
    };

    setMessages((prev) => [userMsg, ...prev]);
    setInputText("");
    setIsTyping(true);

    try {
      if (!chatSessionRef.current) {
        initChatSession(productCatalog);
      }

      // Gọi Gemini API với text thuần túy
      const result = await chatSessionRef.current.sendMessage(userMsg.text);
      const responseText = result.response.text();

      const aiMsg = {
        _id: Math.random().toString(36).substring(7),
        text: responseText,
        createdAt: new Date(),
        user: { _id: 2, name: "AI Assistant" },
      };

      setMessages((prev) => [aiMsg, ...prev]);
    } catch (error) {
      console.error("Lỗi Gemini API:", error);
      const errorMsg = {
        _id: Math.random().toString(36).substring(7),
        text: "Xin lỗi, hiện tại tôi đang gặp chút sự cố kỹ thuật. Bạn thử lại sau nhé!",
        createdAt: new Date(),
        user: { _id: 2, name: "AI Assistant" },
      };
      setMessages((prev) => [errorMsg, ...prev]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleImageInput = async (useCamera = false) => {
    try {
      let permissionResult;
      if (useCamera) {
        permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      } else {
        permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }

      if (permissionResult.granted === false) {
        Alert.alert("Lỗi", "Cần cấp quyền truy cập để sử dụng tính năng này!");
        return;
      }

      const result = useCamera 
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 })
        : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.5 });

      if (!result.canceled && result.assets && result.assets[0].base64) {
        const base64Image = result.assets[0].base64;
        const uri = result.assets[0].uri;

        // Tạo tin nhắn chứa ảnh cho UI
        const defaultText = "Hãy phân tích biểu cảm khuôn mặt trong ảnh này, suy ra cảm xúc của tôi và gợi ý một món ăn có trong danh sách của bạn giúp tôi phù hợp với tâm trạng đó.";
        
        const userMsg = {
          _id: Math.random().toString(36).substring(7),
          text: defaultText,
          image: uri,
          createdAt: new Date(),
          user: { _id: 1 },
        };

        setMessages((prev) => [userMsg, ...prev]);
        setIsTyping(true);

        if (!chatSessionRef.current) {
          initChatSession(productCatalog);
        }

        // Gọi Gemini API với Multimodal (Ảnh + Text)
        const parts = [
          { text: defaultText },
          { inlineData: { data: base64Image, mimeType: "image/jpeg" } }
        ];

        const response = await chatSessionRef.current.sendMessage(parts);
        const responseText = response.response.text();

        const aiMsg = {
          _id: Math.random().toString(36).substring(7),
          text: responseText,
          createdAt: new Date(),
          user: { _id: 2, name: "AI Assistant" },
        };

        setMessages((prev) => [aiMsg, ...prev]);
      }
    } catch (error) {
      console.error("Lỗi xử lý ảnh:", error);
      Alert.alert("Lỗi", "Không thể phân tích ảnh lúc này.");
    } finally {
      setIsTyping(false);
    }
  };

  // Hàm render text chứa mã [PRODUCT:id] thành các phần tử UI bao gồm Card
  const renderMessageText = (text) => {
    // Regex tìm chuỗi [PRODUCT:id]
    const regex = /\[PRODUCT:([a-zA-Z0-9_-]+)\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      // Đẩy phần text trước biến vào mảng
      if (match.index > lastIndex) {
        parts.push({ type: "text", content: text.slice(lastIndex, match.index) });
      }

      // Đẩy phần Product Card vào mảng
      const productId = match[1];
      const product = productCatalog.find((p) => p.id === productId);
      
      parts.push({ type: "product", product });

      lastIndex = regex.lastIndex;
    }

    // Đẩy phần text còn lại
    if (lastIndex < text.length) {
      parts.push({ type: "text", content: text.slice(lastIndex) });
    }

    return parts.map((part, index) => {
      if (part.type === "text") {
        return (
          <Markdown
            key={index}
            style={isDark ? markdownStylesDark : markdownStylesLight}
          >
            {part.content}
          </Markdown>
        );
      } else if (part.type === "product" && part.product) {
        return (
          <ProductSuggestionCard
            key={index}
            product={part.product}
            isDark={isDark}
          />
        );
      }
      return null;
    });
  };

  const renderMessage = ({ item }) => {
    const isUser = item.user._id === 1;

    return (
      <View
        style={[
          styles.messageContainer,
          isUser ? styles.messageContainerUser : styles.messageContainerAI,
        ]}
      >
        {!isUser && <Text style={styles.avatar}>✨</Text>}
        <View
          style={[
            styles.bubble,
            isUser
              ? styles.bubbleUser
              : [styles.bubbleAI, isDark && styles.bubbleAIDark],
          ]}
        >
          {isUser ? (
            <View>
              {item.image && (
                <Image 
                  source={{ uri: item.image }} 
                  style={{ width: 150, height: 150, borderRadius: 10, marginBottom: 8 }} 
                  resizeMode="cover"
                />
              )}
              <Text style={styles.userText}>{item.text}</Text>
            </View>
          ) : (
            <View>{renderMessageText(item.text)}</View>
          )}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={[styles.container, isDark && styles.containerDark]}>
        {/* Header */}
        <View style={[styles.header, isDark && styles.headerDark]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={[styles.closeText, isDark && { color: "#fff" }]}>
              ✕
            </Text>
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, isDark && { color: "#fff" }]}>
              ✨ FoodApp AI
            </Text>
          </View>
          <View style={styles.themeToggle}>
            <Text style={{ fontSize: 12, marginRight: 4 }}>
              {isDark ? "🌙" : "☀️"}
            </Text>
            <Switch
              value={isDark}
              onValueChange={setIsDark}
              trackColor={{ false: "#ccc", true: "#FF6B35" }}
              thumbColor="#fff"
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
        </View>

        {/* Chat List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          inverted // Để tin nhắn mới ở dưới cùng
        />

        {/* Typing indicator */}
        {isTyping && (
          <View style={styles.typingContainer}>
            <ActivityIndicator size="small" color="#FF6B35" />
            <Text style={[styles.typingText, isDark && { color: "#aaa" }]}>
              AI đang suy nghĩ...
            </Text>
          </View>
        )}

        {/* Input bar */}
        <View style={[styles.inputContainer, isDark && styles.inputContainerDark]}>
          <TouchableOpacity onPress={() => handleImageInput(true)} style={styles.iconBtn}>
            <Text style={styles.iconText}>📷</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleImageInput(false)} style={styles.iconBtn}>
            <Text style={styles.iconText}>🖼️</Text>
          </TouchableOpacity>

          <TextInput
            style={[styles.input, isDark && styles.inputDark]}
            placeholder="Bạn muốn ăn gì?"
            placeholderTextColor={isDark ? "#888" : "#999"}
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && { opacity: 0.5 }]}
            onPress={handleSend}
            disabled={!inputText.trim()}
          >
            <Text style={{ color: "#fff", fontWeight: "bold" }}>Gửi</Text>
          </TouchableOpacity>
        </View>
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
    marginTop: 50, // Chừa khoảng trống bên trên để giống popup
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    elevation: 10,
    overflow: "hidden",
  },
  containerDark: {
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerDark: {
    backgroundColor: "#1E1E1E",
    borderBottomColor: "#333",
  },
  closeBtn: {
    padding: 8,
  },
  closeText: {
    fontSize: 20,
    color: "#333",
    fontWeight: "600",
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  themeToggle: {
    flexDirection: "row",
    alignItems: "center",
  },
  listContent: {
    padding: 16,
  },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 16,
    alignItems: "flex-end",
  },
  messageContainerUser: {
    justifyContent: "flex-end",
  },
  messageContainerAI: {
    justifyContent: "flex-start",
  },
  avatar: {
    fontSize: 24,
    marginRight: 8,
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  bubbleUser: {
    backgroundColor: "#FF6B35",
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    elevation: 1,
  },
  bubbleAIDark: {
    backgroundColor: "#242424",
  },
  userText: {
    color: "#fff",
    fontSize: 15,
    lineHeight: 22,
  },
  typingContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 10,
  },
  typingText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#666",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  inputContainerDark: {
    backgroundColor: "#1E1E1E",
    borderTopColor: "#333",
  },
  input: {
    flex: 1,
    backgroundColor: "#f0f0f0",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    minHeight: 40,
    color: "#1a1a1a",
  },
  inputDark: {
    backgroundColor: "#333",
    color: "#fff",
  },
  iconBtn: {
    padding: 6,
    marginRight: 4,
  },
  iconText: {
    fontSize: 22,
  },
  sendBtn: {
    marginLeft: 12,
    backgroundColor: "#FF6B35",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
});

// Styles cho react-native-markdown-display
const markdownStylesLight = {
  body: { color: "#333", fontSize: 15, lineHeight: 22 },
  strong: { fontWeight: "bold" },
  paragraph: { marginTop: 0, marginBottom: 8 },
};

const markdownStylesDark = {
  body: { color: "#eee", fontSize: 15, lineHeight: 22 },
  strong: { fontWeight: "bold", color: "#fff" },
  paragraph: { marginTop: 0, marginBottom: 8 },
};
