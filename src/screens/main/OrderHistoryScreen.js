import {
    collection,
    onSnapshot,
    orderBy,
    query,
    where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { db } from "../../config/firebase";
import { useAuth } from "../../context/AuthContext";

const STATUS_CONFIG = {
  pending: {
    label: "Chờ xác nhận",
    color: "#e67e22",
    bg: "#FEF5E7",
    icon: "⏳",
  },
  confirmed: {
    label: "Đã xác nhận",
    color: "#3498db",
    bg: "#EBF5FB",
    icon: "✅",
  },
  shipping: { label: "Đang giao", color: "#9b59b6", bg: "#F5EEF8", icon: "🚚" },
  done: { label: "Hoàn thành", color: "#27ae60", bg: "#EAFAF1", icon: "🎉" },
  cancelled: { label: "Đã hủy", color: "#e74c3c", bg: "#FDEDEC", icon: "❌" },
};

const FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ duyệt" },
  { key: "confirmed", label: "Đã duyệt" },
  { key: "shipping", label: "Đang giao" },
  { key: "done", label: "Hoàn thành" },
];

export default function OrderHistoryScreen({ navigation }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    // Lắng nghe realtime đơn hàng của user hiện tại
    const q = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
    );
    const unsub = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [user]);

  useEffect(() => {
    if (activeTab === "all") {
      setFiltered(orders);
    } else {
      setFiltered(orders.filter((o) => o.status === activeTab));
    }
  }, [orders, activeTab]);

  const formatPrice = (p) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(p);

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Progress bar trạng thái
  const StatusProgress = ({ status }) => {
    const steps = ["pending", "confirmed", "shipping", "done"];
    const currentIdx = steps.indexOf(status);
    return (
      <View style={styles.progressWrap}>
        {steps.map((step, idx) => {
          const cfg = STATUS_CONFIG[step];
          const reached = idx <= currentIdx;
          return (
            <View key={step} style={styles.progressItem}>
              <View
                style={[
                  styles.progressDot,
                  { backgroundColor: reached ? cfg.color : "#e0e0e0" },
                ]}
              >
                <Text style={{ fontSize: 10 }}>{reached ? "✓" : ""}</Text>
              </View>
              <Text
                style={[
                  styles.progressLabel,
                  {
                    color: reached ? cfg.color : "#ccc",
                    fontWeight: reached ? "600" : "400",
                  },
                ]}
              >
                {cfg.label.split(" ")[0]}
              </Text>
              {/* Đường nối */}
              {idx < steps.length - 1 && (
                <View
                  style={[
                    styles.progressLine,
                    {
                      backgroundColor:
                        idx < currentIdx
                          ? STATUS_CONFIG[steps[idx + 1]].color
                          : "#e0e0e0",
                    },
                  ]}
                />
              )}
            </View>
          );
        })}
      </View>
    );
  };

  const renderItem = ({ item }) => {
    const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
    return (
      <View style={styles.card}>
        {/* Header card */}
        <View style={styles.cardHeader}>
          <Text style={styles.orderId}>
            🧾 #{item.orderId?.slice(0, 8).toUpperCase()}
          </Text>
          <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
            <Text style={[styles.badgeText, { color: cfg.color }]}>
              {cfg.icon} {cfg.label}
            </Text>
          </View>
        </View>

        {/* Progress bar */}
        {item.status !== "cancelled" && <StatusProgress status={item.status} />}

        {/* Danh sách món */}
        <View style={styles.itemsList}>
          {item.items?.slice(0, 2).map((p, idx) => (
            <View key={idx} style={styles.productRow}>
              {p.hinhanh ? (
                <Image source={{ uri: p.hinhanh }} style={styles.productImg} />
              ) : (
                <View style={[styles.productImg, styles.noImg]}>
                  <Text style={{ fontSize: 18 }}>🍽️</Text>
                </View>
              )}
              <Text style={styles.productName} numberOfLines={1}>
                {p.tensp}
              </Text>
              <Text style={styles.productQty}>x{p.qty}</Text>
              <Text style={styles.productPrice}>
                {formatPrice(p.gia * p.qty)}
              </Text>
            </View>
          ))}
          {item.items?.length > 2 && (
            <Text style={styles.moreItems}>
              +{item.items.length - 2} món khác...
            </Text>
          )}
        </View>

        {/* Footer card */}
        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          <Text style={styles.totalText}>{formatPrice(item.total)}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🧾 Đơn Hàng Của Tôi</Text>
      </View>

      {/* Filter tabs */}
      <View style={styles.tabsWrap}>
        <FlatList
          data={FILTER_TABS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(t) => t.key}
          contentContainerStyle={styles.tabs}
          renderItem={({ item: tab }) => (
            <TouchableOpacity
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.key && styles.tabTextActive,
                ]}
              >
                {tab.label}
              </Text>
              {/* Badge số lượng */}
              <View
                style={[
                  styles.tabBadge,
                  {
                    backgroundColor: activeTab === tab.key ? "#fff" : "#f0f0f0",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBadgeText,
                    { color: activeTab === tab.key ? "#FF6B35" : "#888" },
                  ]}
                >
                  {tab.key === "all"
                    ? orders.length
                    : orders.filter((o) => o.status === tab.key).length}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#FF6B35"
          style={{ marginTop: 60 }}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={{ fontSize: 60, marginBottom: 12 }}>🛒</Text>
              <Text style={styles.emptyText}>
                {activeTab === "all"
                  ? "Bạn chưa có đơn hàng nào"
                  : "Không có đơn hàng ở trạng thái này"}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fafafa" },

  header: {
    backgroundColor: "#FF6B35",
    paddingTop: 55,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },

  // Tabs
  tabsWrap: { backgroundColor: "#fff", paddingVertical: 10 },
  tabs: { paddingHorizontal: 16, gap: 8 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
    gap: 6,
  },
  tabActive: { backgroundColor: "#FF6B35" },
  tabText: { fontSize: 13, color: "#888", fontWeight: "500" },
  tabTextActive: { color: "#fff", fontWeight: "700" },
  tabBadge: { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeText: { fontSize: 11, fontWeight: "700" },

  list: { padding: 14, paddingBottom: 100 },

  // Card
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 14,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  orderId: { fontSize: 14, fontWeight: "700", color: "#2c3e50" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: "700" },

  // Progress
  progressWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  progressItem: { flex: 1, alignItems: "center", position: "relative" },
  progressDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  progressLabel: { fontSize: 9, textAlign: "center" },
  progressLine: {
    position: "absolute",
    top: 12,
    left: "50%",
    width: "100%",
    height: 2,
  },

  // Items
  itemsList: { borderTopWidth: 1, borderTopColor: "#f5f5f5", paddingTop: 10 },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  productImg: { width: 40, height: 40, borderRadius: 8, marginRight: 10 },
  noImg: {
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  productName: { flex: 1, fontSize: 13, fontWeight: "600", color: "#1a1a1a" },
  productQty: { fontSize: 13, color: "#aaa", marginRight: 10 },
  productPrice: { fontSize: 13, fontWeight: "700", color: "#FF6B35" },
  moreItems: { fontSize: 12, color: "#aaa", fontStyle: "italic", marginTop: 2 },

  // Footer
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#f5f5f5",
    paddingTop: 10,
    marginTop: 6,
  },
  dateText: { fontSize: 12, color: "#aaa" },
  totalText: { fontSize: 16, fontWeight: "800", color: "#1a1a1a" },

  // Empty
  emptyWrap: { alignItems: "center", marginTop: 80 },
  emptyText: { fontSize: 15, color: "#aaa", textAlign: "center" },
});
