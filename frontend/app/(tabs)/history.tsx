import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ProductCard from "../../src/components/ProductCard";
import { api, getDeviceId, ProductSummary } from "../../src/api";
import { theme } from "../../src/theme";

export default function HistoryScreen() {
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const id = await getDeviceId();
      const data = await api.listHistory(id);
      setItems(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  const clear = async () => {
    Alert.alert("Clear history?", "This removes all scanned products.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          const id = await getDeviceId();
          await api.clearHistory(id);
          setItems([]);
        },
      },
    ]);
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
      testID="history-screen"
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>History</Text>
          <Text style={styles.subtitle}>
            Recently scanned & viewed products
          </Text>
        </View>
        {items.length > 0 ? (
          <TouchableOpacity
            testID="clear-history-btn"
            onPress={clear}
            style={styles.clearBtn}
          >
            <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.barcode}
        renderItem={({ item }) => <ProductCard product={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons
                name="time-outline"
                size={40}
                color={theme.colors.muted}
              />
              <Text style={styles.emptyTitle}>No history yet</Text>
              <Text style={styles.emptyText}>
                Products you scan or view will appear here.
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  title: { fontSize: 26, fontWeight: "800", color: theme.colors.textPrimary },
  subtitle: { fontSize: 13, color: theme.colors.textSecondary },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  clearText: { color: theme.colors.danger, fontWeight: "600", fontSize: 13 },
  list: { padding: 16, paddingBottom: 40 },
  empty: { alignItems: "center", gap: 8, padding: 50 },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
});
