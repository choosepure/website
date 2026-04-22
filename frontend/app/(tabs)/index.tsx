import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  ImageBackground,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ProductCard from "../../src/components/ProductCard";
import { api, ProductSummary } from "../../src/api";
import { theme } from "../../src/theme";

export default function HomeScreen() {
  const router = useRouter();
  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await api.featured();
      setFeatured(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.container} testID="home-screen" edges={["top"]}>
      <FlatList
        data={featured}
        keyExtractor={(i) => i.barcode}
        renderItem={({ item }) => <ProductCard product={item} />}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={theme.colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <ImageBackground
              source={{
                uri: "https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg",
              }}
              style={styles.hero}
              imageStyle={styles.heroImg}
            >
              <View style={styles.heroOverlay} />
              <View style={styles.heroContent}>
                <Text style={styles.kicker}>OpenFoodClone</Text>
                <Text style={styles.heroTitle}>
                  Know what{"\n"}you eat.
                </Text>
                <Text style={styles.heroSub}>
                  Scan any food product to reveal its Nutri-Score, ingredients,
                  and impact on you and the planet.
                </Text>
                <TouchableOpacity
                  testID="hero-scan-btn"
                  style={styles.heroBtn}
                  activeOpacity={0.85}
                  onPress={() => router.push("/scan")}
                >
                  <Ionicons name="barcode-outline" color="#fff" size={18} />
                  <Text style={styles.heroBtnText}>Scan a product</Text>
                </TouchableOpacity>
              </View>
            </ImageBackground>

            <View style={styles.quickRow}>
              <QuickAction
                icon="search-outline"
                label="Search"
                testID="quick-search"
                onPress={() => router.push("/search")}
              />
              <QuickAction
                icon="time-outline"
                label="History"
                testID="quick-history"
                onPress={() => router.push("/history")}
              />
              <QuickAction
                icon="heart-outline"
                label="Favorites"
                testID="quick-favorites"
                onPress={() => router.push("/favorites")}
              />
              <QuickAction
                icon="add-circle-outline"
                label="Contribute"
                testID="quick-contribute"
                onPress={() => router.push("/add-product")}
              />
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Featured products</Text>
              <Text style={styles.sectionHint}>Popular worldwide</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : error ? (
            <View style={styles.empty}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={load} style={styles.retryBtn}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.emptyText}>No products to display</Text>
          )
        }
      />
    </SafeAreaView>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: any;
  label: string;
  onPress: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      style={styles.quickBtn}
      activeOpacity={0.75}
      onPress={onPress}
    >
      <View style={styles.quickIcon}>
        <Ionicons name={icon} size={20} color={theme.colors.primary} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, paddingBottom: 40 },
  hero: {
    height: 220,
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 16,
    justifyContent: "flex-end",
  },
  heroImg: { resizeMode: "cover" },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(26,29,26,0.55)",
  },
  heroContent: { padding: 20, gap: 6 },
  kicker: {
    color: "#CFEACB",
    fontSize: 11,
    letterSpacing: 1.4,
    fontWeight: "700",
  },
  heroTitle: {
    color: "#fff",
    fontSize: 30,
    fontWeight: "800",
    lineHeight: 34,
  },
  heroSub: { color: "#E8E7E1", fontSize: 13, lineHeight: 18, marginTop: 4 },
  heroBtn: {
    marginTop: 14,
    backgroundColor: theme.colors.primary,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  heroBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  quickRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  quickBtn: { alignItems: "center", gap: 6, flex: 1 },
  quickIcon: {
    backgroundColor: "#fff",
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  quickLabel: {
    fontSize: 11,
    color: theme.colors.textPrimary,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  sectionHint: { fontSize: 12, color: theme.colors.textSecondary },
  empty: { padding: 40, alignItems: "center", gap: 12 },
  emptyText: { color: theme.colors.textSecondary, textAlign: "center" },
  errorText: { color: theme.colors.danger, textAlign: "center" },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
  },
  retryText: { color: "#fff", fontWeight: "700" },
});
