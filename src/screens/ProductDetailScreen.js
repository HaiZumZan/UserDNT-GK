import {
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useCart } from "../context/CartContext";

export default function ProductDetailScreen({ navigation, route }) {
  const { product } = route.params;
  const { addToCart } = useCart();

  const formatPrice = (p) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(p);

  const handleAdd = () => {
    addToCart(product);
    Alert.alert(
      "✅ Đã thêm vào giỏ",
      `${product.tensp} đã được thêm vào giỏ hàng`,
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Ảnh */}
        {product.hinhanh ? (
          <Image source={{ uri: product.hinhanh }} style={styles.img} />
        ) : (
          <View style={[styles.img, styles.noImg]}>
            <Text style={{ fontSize: 80 }}>🍽️</Text>
          </View>
        )}

        {/* Back button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={{ fontSize: 20 }}>←</Text>
        </TouchableOpacity>

        {/* Info */}
        <View style={styles.info}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{product.loaisp}</Text>
          </View>
          <Text style={styles.name}>{product.tensp}</Text>
          <Text style={styles.price}>{formatPrice(product.gia)}</Text>
          <Text style={styles.desc}>
            {product.mota || product.description || "Món ăn ngon được chế biến từ nguyên liệu tươi. Giao hàng nhanh trong 30 phút."}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>Tổng giá</Text>
          <Text style={styles.footerPrice}>{formatPrice(product.gia)}</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addBtnText}>+ Thêm vào giỏ</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  img: { width: "100%", height: 300, resizeMode: "cover" },
  noImg: {
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
  },
  backBtn: {
    position: "absolute",
    top: 50,
    left: 16,
    backgroundColor: "#fff",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    elevation: 4,
  },
  info: { padding: 24 },
  badge: {
    backgroundColor: "#FFF0E8",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  badgeText: { color: "#FF6B35", fontWeight: "700", fontSize: 13 },
  name: { fontSize: 26, fontWeight: "800", color: "#1a1a1a", marginBottom: 8 },
  price: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FF6B35",
    marginBottom: 16,
  },
  desc: { fontSize: 15, color: "#888", lineHeight: 24 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    backgroundColor: "#fff",
  },
  footerLabel: { fontSize: 13, color: "#aaa" },
  footerPrice: { fontSize: 20, fontWeight: "800", color: "#1a1a1a" },
  addBtn: {
    backgroundColor: "#FF6B35",
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  addBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
