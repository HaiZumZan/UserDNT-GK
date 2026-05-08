import { addDoc, collection } from "firebase/firestore";
import { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import uuid from "react-native-uuid";
import { db } from "../../config/firebase";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const CartItemView = ({ item, updateQty, removeFromCart, formatPrice }) => {
  const [localQty, setLocalQty] = useState(String(item.qty));

  useEffect(() => {
    setLocalQty(String(item.qty));
  }, [item.qty]);

  return (
    <View style={styles.item}>
      <View style={styles.checkbox}>
        <Text style={{ color: "#FF6B35" }}>✓</Text>
      </View>
      {item.hinhanh ? (
        <Image source={{ uri: item.hinhanh }} style={styles.itemImg} />
      ) : (
        <View style={[styles.itemImg, styles.noImg]}>
          <Text style={{ fontSize: 24 }}>🍽️</Text>
        </View>
      )}
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.tensp}
        </Text>
        <Text style={styles.itemPrice}>{formatPrice(item.gia * item.qty)}</Text>
        <View style={styles.qtyRow}>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => updateQty(item.id, item.qty - 1)}
          >
            <Text style={styles.qtyBtnText}>−</Text>
          </TouchableOpacity>
          <TextInput
            style={styles.qtyInput}
            value={localQty}
            keyboardType="numeric"
            onChangeText={(val) => {
              setLocalQty(val);
              const num = parseInt(val, 10);
              if (!isNaN(num) && num > 0) {
                updateQty(item.id, num);
              }
            }}
            onEndEditing={() => {
              if (localQty === "" || isNaN(parseInt(localQty, 10)) || parseInt(localQty, 10) <= 0) {
                setLocalQty(String(item.qty));
              }
            }}
          />
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => updateQty(item.id, item.qty + 1)}
          >
            <Text style={styles.qtyBtnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => removeFromCart(item.id)}
        style={{ padding: 6 }}
      >
        <Text style={{ fontSize: 18, color: "#e74c3c" }}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );
};

export default function CartScreen({ navigation }) {
  const { cartItems, updateQty, removeFromCart, clearCart, totalPrice } =
    useCart();
  const { user, userProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("COD");

  const deliveryFee = 0;
  const discount = cartItems.length > 0 ? Math.round(totalPrice * 0.1) : 0;
  const total = totalPrice - discount + deliveryFee;

  const formatPrice = (p) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(p);

  const handleOrder = async () => {
    if (cartItems.length === 0) {
      Alert.alert("Giỏ hàng trống");
      return;
    }
    if (!userProfile?.address1) {
      Alert.alert(
        "Chưa có địa chỉ",
        "Vui lòng cập nhật địa chỉ giao hàng trong Profile trước khi đặt hàng.",
      );
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(db, "orders"), {
        orderId: uuid.v4(),
        userId: user.uid,
        userName: userProfile?.fullName || "",
        userEmail: user.email,
        userPhone: userProfile?.phone || "",
        deliveryAddress: userProfile?.address1 || "Chưa có địa chỉ",
        items: cartItems.map((i) => ({
          id: i.id,
          idsanpham: i.idsanpham,
          tensp: i.tensp,
          gia: i.gia,
          qty: i.qty,
          hinhanh: i.hinhanh || "",
        })),
        totalItems: cartItems.length,
        subTotal: totalPrice,
        deliveryFee,
        discount,
        total,
        paymentMethod,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
      clearCart();
      Alert.alert(
        "🎉 Đặt hàng thành công!",
        paymentMethod === "BANK" 
          ? "Đơn hàng chờ xác nhận. Vui lòng chuyển khoản theo thông tin cửa hàng."
          : "Đơn hàng đã được gửi đến admin. Vui lòng chờ xác nhận.",
        [
          {
            text: "Xem đơn hàng",
            onPress: () => navigation.navigate("OrderHistory"),
          },
          { text: "OK" },
        ],
      );
    } catch {
      Alert.alert("Lỗi", "Không thể đặt hàng. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => (
    <CartItemView 
      item={item} 
      updateQty={updateQty} 
      removeFromCart={removeFromCart} 
      formatPrice={formatPrice} 
    />
  );

  return (
    <View style={styles.container}>
      {/* Header với nút xem lịch sử */}
      <View style={styles.header}>
        <View>
          <Text style={styles.locLabel}>DELIVERY LOCATION</Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={styles.locValue}>
              {userProfile?.address1 || "Chưa có địa chỉ"}
            </Text>
            <TouchableOpacity style={styles.changeBtn}>
              <Text style={styles.changeBtnText}>Change</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ✅ Nút xem lịch sử đơn hàng */}
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => navigation.navigate("OrderHistory")}
        >
          <Text style={styles.historyIcon}>🧾</Text>
          <Text style={styles.historyText}>Lịch sử</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        {cartItems.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={{ fontSize: 60, marginBottom: 12 }}>🛒</Text>
            <Text style={styles.empty}>Giỏ hàng trống</Text>
            <TouchableOpacity
              style={styles.viewHistoryBtn}
              onPress={() => navigation.navigate("OrderHistory")}
            >
              <Text style={styles.viewHistoryText}>Xem lịch sử đơn hàng →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <FlatList
              data={cartItems}
              keyExtractor={(i) => i.id}
              renderItem={renderItem}
              scrollEnabled={false}
            />

            {/* Payment Method Selection */}
            <View style={styles.paymentMethodCard}>
              <Text style={styles.summaryTitle}>Payment Method</Text>
              
              <TouchableOpacity
                style={styles.paymentOption}
                onPress={() => setPaymentMethod("COD")}
              >
                <View style={{flexDirection: "row", alignItems: "center"}}>
                  <Text style={{fontSize: 20, marginRight: 10}}>💵</Text>
                  <Text style={[styles.paymentOptionText, paymentMethod === "COD" && styles.paymentOptionTextActive]}>
                    Thanh toán khi nhận hàng
                  </Text>
                </View>
                <View style={styles.radioOutline}>
                  {paymentMethod === "COD" && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.paymentOption, { borderBottomWidth: 0 }]}
                onPress={() => setPaymentMethod("BANK")}
              >
                <View style={{flexDirection: "row", alignItems: "center"}}>
                  <Text style={{fontSize: 20, marginRight: 10}}>💳</Text>
                  <Text style={[styles.paymentOptionText, paymentMethod === "BANK" && styles.paymentOptionTextActive]}>
                    Chuyển khoản (Bank Transfer)
                  </Text>
                </View>
                <View style={styles.radioOutline}>
                  {paymentMethod === "BANK" && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            </View>

            {/* Payment Summary */}
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Payment Summary</Text>
              {[
                {
                  label: `Total Items (${cartItems.length})`,
                  value: formatPrice(totalPrice),
                },
                { label: "Delivery Fee", value: "Free" },
                {
                  label: "Discount",
                  value: `-${formatPrice(discount)}`,
                  red: true,
                },
              ].map((row) => (
                <View key={row.label} style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{row.label}</Text>
                  <Text
                    style={[
                      styles.summaryValue,
                      row.red && { color: "#e74c3c" },
                    ]}
                  >
                    {row.value}
                  </Text>
                </View>
              ))}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text
                  style={[
                    styles.summaryLabel,
                    { fontWeight: "700", fontSize: 16 },
                  ]}
                >
                  Total
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    { fontWeight: "700", fontSize: 16 },
                  ]}
                >
                  {formatPrice(total)}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {cartItems.length > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.orderBtn, loading && { opacity: 0.7 }]}
            onPress={handleOrder}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.orderBtnText}>Order Now</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fafafa" },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  locLabel: {
    fontSize: 11,
    color: "#FF6B35",
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 4,
  },
  locValue: { fontSize: 16, fontWeight: "700", color: "#1a1a1a" },
  changeBtn: {
    borderWidth: 1,
    borderColor: "#FF6B35",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginLeft: 8,
  },
  changeBtnText: { color: "#FF6B35", fontSize: 11, fontWeight: "600" },

  // ✅ Nút lịch sử
  historyBtn: { alignItems: "center" },
  historyIcon: { fontSize: 24 },
  historyText: {
    fontSize: 11,
    color: "#FF6B35",
    fontWeight: "600",
    marginTop: 2,
  },

  item: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    elevation: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#FF6B35",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  itemImg: { width: 60, height: 60, borderRadius: 12, marginRight: 12 },
  noImg: {
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  itemInfo: { flex: 1 },
  itemName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 3,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FF6B35",
    marginBottom: 6,
  },
  qtyRow: { flexDirection: "row", alignItems: "center" },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    justifyContent: "center",
    alignItems: "center",
  },
  qtyBtnText: { fontSize: 16, color: "#333" },
  qtyInput: {
    marginHorizontal: 8,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    width: 40,
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    color: "#1a1a1a",
  },
  qty: { marginHorizontal: 14, fontSize: 15, fontWeight: "700" },

  summary: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 14,
  },
  paymentMethodCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
  },
  paymentOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  paymentOptionText: { fontSize: 15, color: "#555" },
  paymentOptionTextActive: { fontWeight: "700", color: "#FF6B35" },
  radioOutline: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#FF6B35",
    justifyContent: "center",
    alignItems: "center",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingTop: 12,
    marginTop: 4,
  },
  summaryLabel: { fontSize: 14, color: "#888" },
  summaryValue: { fontSize: 14, color: "#1a1a1a", fontWeight: "500" },

  radioInner: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: "#FF6B35",
  },
  
  footer: {
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  orderBtn: {
    backgroundColor: "#FF6B35",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
  },
  orderBtnText: { color: "#fff", fontSize: 17, fontWeight: "bold" },

  emptyWrap: { alignItems: "center", marginTop: 80 },
  empty: { fontSize: 16, color: "#aaa", marginBottom: 16 },
  viewHistoryBtn: {
    borderWidth: 1.5,
    borderColor: "#FF6B35",
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  viewHistoryText: { color: "#FF6B35", fontWeight: "600", fontSize: 14 },
});
