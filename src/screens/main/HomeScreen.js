import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../config/firebase";
import { useAuth } from "../../context/AuthContext";
import AIChatBubble from "../../components/AIChatBubble";
import AIChatModal from "../../components/AIChatModal";

const { width } = Dimensions.get("window");

const CATEGORIES = [
  {
    id: "Burger",
    label: "Burgers",
    color: "#FFA500",
    image: require("../../../assets/images/category-burger.png"),
  },
  {
    id: "Pizza",
    label: "Pizza",
    color: "#2C5F4E",
    image: require("../../../assets/images/category-pizza.png"),
  },
  {
    id: "Burrito",
    label: "Burrito",
    color: "#D2691E",
    image: require("../../../assets/images/category-burrito.png"),
  },
];

export default function HomeScreen({ navigation }) {
  const { userProfile } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [isAIChatVisible, setAIChatVisible] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "sanpham"), (snap) => {
      setFeatured(
        snap.docs.map((d) => ({ id: d.id, ...d.data() })).slice(0, 4),
      );
    });
    return unsub;
  }, []);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.deliverTo}>DELIVER TO</Text>
          <TouchableOpacity style={styles.locationRow}>
            <Text style={styles.location}>
              {userProfile?.address1 || "Chọn địa chỉ"} ▼
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.cartBtn}
          onPress={() => navigation.getParent()?.navigate("Cart")}
        >
          <Text style={{ fontSize: 22 }}>🛒</Text>
        </TouchableOpacity>
      </View>

      {/* Banner */}
      <View style={styles.banner}>
        <View style={styles.bannerLeft}>
          <Text style={styles.bannerTag}>SUMMER</Text>
          <Text style={styles.bannerTitle}>SUMMER{"\n"}COMBO</Text>
          <Text style={styles.bannerPrice}>$10.88</Text>
        </View>
        <View style={styles.bannerRight}>
          <Text style={{ fontSize: 80 }}>🍔</Text>
        </View>
      </View>

      {/* Danh mục — dùng Image thay vì emoji */}
      {CATEGORIES.map((cat) => (
        <TouchableOpacity
          key={cat.id}
          style={[styles.categoryCard, { backgroundColor: cat.color }]}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate("CategoryScreen", { category: cat.id })
          }
        >
          {/* Tên danh mục */}
          <Text style={styles.categoryLabel}>{cat.label.toUpperCase()}</Text>

          {/* ✅ Dùng Image thay cho Text emoji */}
          <Image
            source={cat.image}
            style={styles.categoryImage}
            resizeMode="contain"
          />

          {/* Nút mũi tên */}
          <View style={styles.arrowBtn}>
            <Text style={{ color: "#fff" }}>→</Text>
          </View>
        </TouchableOpacity>
      ))}

      <View style={{ height: 30 }} />

      {/* Tích hợp AI Chat */}
      <AIChatBubble onPress={() => setAIChatVisible(true)} />
      {isAIChatVisible && (
        <AIChatModal
          visible={isAIChatVisible}
          onClose={() => setAIChatVisible(false)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 16,
  },
  deliverTo: {
    fontSize: 11,
    color: "#FF6B35",
    fontWeight: "700",
    letterSpacing: 1,
  },
  locationRow: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  location: { fontSize: 14, fontWeight: "600", color: "#222" },
  cartBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
  },
  banner: {
    marginHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "#D2691E",
    flexDirection: "row",
    padding: 20,
    marginBottom: 14,
    overflow: "hidden",
    height: 160,
  },
  bannerLeft: { flex: 1, justifyContent: "center" },
  bannerTag: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    opacity: 0.8,
    marginBottom: 4,
  },
  bannerTitle: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "900",
    lineHeight: 30,
  },
  bannerPrice: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 8,
  },
  bannerRight: { justifyContent: "flex-end" },

  // Card danh mục
  categoryCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    height: 110,
    marginBottom: 14,
    justifyContent: "center",
    paddingLeft: 24,
    overflow: "hidden", // ← quan trọng để ảnh không tràn ra ngoài border radius
  },
  categoryLabel: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
  },

  // ✅ Style cho ảnh danh mục
  categoryImage: {
    position: "absolute",
    right: -10, // đẩy ảnh ra sát cạnh phải
    bottom: -5, // đẩy ảnh xuống dưới một chút
    width: 140,
    height: 140,
  },

  arrowBtn: {
    position: "absolute",
    left: 24,
    bottom: 16,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
});
