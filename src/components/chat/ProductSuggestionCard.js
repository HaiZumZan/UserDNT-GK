import { useNavigation } from "@react-navigation/native";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useCart } from "../../context/CartContext";

export default function ProductSuggestionCard({ product, isDark }) {
  const navigation = useNavigation();
  const { addToCart } = useCart();

  if (!product) return null;

  const formatPrice = (p) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(p);

  const handlePress = () => {
    // Để navigate được từ Modal, ta cần navigation prop hoặc dùng hook
    navigation.navigate("ProductDetail", { product });
  };

  return (
    <View style={[styles.card, isDark && styles.cardDark]}>
      {product.hinhanh ? (
        <Image source={{ uri: product.hinhanh }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={{ fontSize: 30 }}>🍽️</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text
          style={[styles.name, isDark && { color: "#fff" }]}
          numberOfLines={1}
        >
          {product.tensp}
        </Text>
        <Text style={[styles.price, isDark && { color: "#FFaa88" }]}>
          {formatPrice(product.gia)}
        </Text>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.detailBtn} onPress={handlePress}>
            <Text style={styles.detailText}>Xem chi tiết</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => addToCart(product)}
          >
            <Text style={styles.addText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: "#eee",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    elevation: 2,
  },
  cardDark: {
    backgroundColor: "#2A2A2A",
    borderColor: "#444",
  },
  image: {
    width: 70,
    height: 70,
    borderRadius: 8,
    marginRight: 10,
  },
  placeholder: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  info: {
    flex: 1,
    justifyContent: "space-between",
  },
  name: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333",
  },
  price: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FF6B35",
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  detailBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: "#f0f0f0",
    borderRadius: 6,
  },
  detailText: {
    fontSize: 12,
    color: "#555",
    fontWeight: "600",
  },
  addBtn: {
    width: 28,
    height: 28,
    backgroundColor: "#FF6B35",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  addText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
    lineHeight: 18,
  },
});
