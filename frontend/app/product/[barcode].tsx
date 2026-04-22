import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  api,
  detailToSummary,
  getDeviceId,
  ProductDetail,
} from "../../src/api";
import { theme, nutriColor, novaColor, novaLabel } from "../../src/theme";

export default function ProductDetailScreen() {
  const { barcode } = useLocalSearchParams<{ barcode: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!barcode) return;
      setLoading(true);
      setError(null);
      try {
        const [detail, favorites, id] = await Promise.all([
          api.getProduct(String(barcode)),
          getDeviceId().then((i) => api.listFavorites(i)),
          getDeviceId(),
        ]);
        if (cancelled) return;
        setProduct(detail);
        setIsFavorite(favorites.some((f) => f.barcode === detail.barcode));
        // Add to history
        api.addHistory(id, detailToSummary(detail)).catch(() => {});
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load product");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [barcode]);

  const toggleFavorite = async () => {
    if (!product) return;
    const id = await getDeviceId();
    if (isFavorite) {
      await api.removeFavorite(id, product.barcode);
      setIsFavorite(false);
    } else {
      await api.addFavorite(id, detailToSummary(product));
      setIsFavorite(true);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered} testID="product-loading">
        <ActivityIndicator color={theme.colors.primary} size="large" />
        <Text style={styles.loadingText}>Looking up {barcode}...</Text>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.centered} testID="product-error">
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={theme.colors.danger}
        />
        <Text style={styles.errorTitle}>Product not found</Text>
        <Text style={styles.errorText}>{error || "No data available"}</Text>
        <Text style={styles.errorBarcode}>Barcode: {barcode}</Text>
        <TouchableOpacity
          testID="contribute-btn"
          style={styles.primaryBtn}
          onPress={() =>
            router.replace({
              pathname: "/add-product",
              params: { barcode: String(barcode) },
            })
          }
        >
          <Text style={styles.primaryBtnText}>Contribute this product</Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID="back-btn-error"
          onPress={() => router.back()}
          style={styles.backLink}
        >
          <Text style={styles.linkText}>Go back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
      testID="product-detail-screen"
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          testID="back-btn"
          onPress={() => router.back()}
          style={styles.iconBtn}
        >
          <Ionicons
            name="chevron-back"
            size={22}
            color={theme.colors.textPrimary}
          />
        </TouchableOpacity>
        <TouchableOpacity
          testID="fav-toggle-btn"
          onPress={toggleFavorite}
          style={[
            styles.iconBtn,
            isFavorite && { backgroundColor: theme.colors.primary },
          ]}
        >
          <Ionicons
            name={isFavorite ? "heart" : "heart-outline"}
            size={22}
            color={isFavorite ? "#fff" : theme.colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          {product.image_url ? (
            <Image
              source={{ uri: product.image_url }}
              style={styles.heroImage}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.heroImage, styles.noImage]}>
              <Ionicons name="image-outline" size={40} color={theme.colors.muted} />
              <Text style={styles.noImageText}>No image</Text>
            </View>
          )}
        </View>

        <Text style={styles.name} testID="product-name">
          {product.name}
        </Text>
        {product.brand ? (
          <Text style={styles.brand}>{product.brand}</Text>
        ) : null}
        {product.quantity ? (
          <Text style={styles.quantity}>{product.quantity}</Text>
        ) : null}
        {product.is_user_contributed ? (
          <View style={styles.contribBadge}>
            <Ionicons name="people-outline" size={12} color={theme.colors.primary} />
            <Text style={styles.contribText}>User contributed</Text>
          </View>
        ) : null}

        <View style={styles.scoreRow}>
          <ScoreTile
            label="Nutri-Score"
            value={(product.nutriscore || "?").toUpperCase()}
            color={nutriColor(product.nutriscore)}
            testID="score-nutri"
          />
          <ScoreTile
            label="NOVA"
            value={product.nova_group ? String(product.nova_group) : "?"}
            caption={novaLabel(product.nova_group)}
            color={novaColor(product.nova_group)}
            testID="score-nova"
          />
          <ScoreTile
            label="Eco-Score"
            value={(product.ecoscore || "?").toUpperCase()}
            color={nutriColor(product.ecoscore)}
            testID="score-eco"
          />
        </View>

        {product.ingredients_text ? (
          <Section title="Ingredients" testID="section-ingredients">
            <Text style={styles.paragraph}>{product.ingredients_text}</Text>
          </Section>
        ) : null}

        {product.allergens.length > 0 ? (
          <Section title="Allergens" testID="section-allergens">
            <View style={styles.chipsRow}>
              {product.allergens.map((a) => (
                <View key={a} style={styles.allergenChip}>
                  <Text style={styles.allergenText}>{a}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        <Section title="Nutrition facts (per 100g)" testID="section-nutrition">
          <View style={styles.nutrTable}>
            {nutritionRows(product).map((row, i, arr) => (
              <View
                key={row.label}
                style={[
                  styles.nutrRow,
                  i === arr.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <Text style={styles.nutrLabel}>{row.label}</Text>
                <Text style={styles.nutrValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </Section>

        {product.categories.length > 0 ? (
          <Section title="Categories" testID="section-categories">
            <View style={styles.chipsRow}>
              {product.categories.map((c) => (
                <View key={c} style={styles.chip}>
                  <Text style={styles.chipText}>{c}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {product.labels.length > 0 ? (
          <Section title="Labels" testID="section-labels">
            <View style={styles.chipsRow}>
              {product.labels.map((c) => (
                <View key={c} style={styles.chip}>
                  <Text style={styles.chipText}>{c}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {product.packaging ? (
          <Section title="Packaging" testID="section-packaging">
            <Text style={styles.paragraph}>{product.packaging}</Text>
          </Section>
        ) : null}

        <Text style={styles.barcodeFooter}>Barcode: {product.barcode}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function ScoreTile({
  label,
  value,
  caption,
  color,
  testID,
}: {
  label: string;
  value: string;
  caption?: string;
  color: string;
  testID?: string;
}) {
  return (
    <View style={styles.scoreTile} testID={testID}>
      <Text style={styles.scoreLabel}>{label}</Text>
      <View style={[styles.scoreDot, { backgroundColor: color }]}>
        <Text style={styles.scoreValue}>{value}</Text>
      </View>
      {caption ? (
        <Text style={styles.scoreCaption} numberOfLines={2}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

function Section({
  title,
  testID,
  children,
}: {
  title: string;
  testID?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section} testID={testID}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function fmt(v: number | null | undefined, unit: string): string {
  if (v === null || v === undefined || isNaN(Number(v))) return "—";
  const n = Number(v);
  return `${n.toFixed(n < 10 ? 1 : 0)} ${unit}`;
}

function nutritionRows(p: ProductDetail) {
  const n = p.nutriments;
  return [
    { label: "Energy", value: fmt(n.energy_kcal_100g ?? null, "kcal") },
    { label: "Fat", value: fmt(n.fat_100g ?? null, "g") },
    { label: "Saturated fat", value: fmt(n.saturated_fat_100g ?? null, "g") },
    { label: "Carbohydrates", value: fmt(n.carbohydrates_100g ?? null, "g") },
    { label: "Sugars", value: fmt(n.sugars_100g ?? null, "g") },
    { label: "Fiber", value: fmt(n.fiber_100g ?? null, "g") },
    { label: "Proteins", value: fmt(n.proteins_100g ?? null, "g") },
    { label: "Salt", value: fmt(n.salt_100g ?? null, "g") },
  ];
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.background,
    padding: 24,
    gap: 8,
  },
  loadingText: { color: theme.colors.textSecondary, marginTop: 8 },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.textPrimary,
    marginTop: 10,
  },
  errorText: {
    color: theme.colors.textSecondary,
    textAlign: "center",
    fontSize: 13,
  },
  errorBarcode: { color: theme.colors.muted, fontSize: 12, marginBottom: 14 },
  primaryBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700" },
  backLink: { marginTop: 8 },
  linkText: { color: theme.colors.primary, fontWeight: "600" },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  content: { padding: 16, paddingBottom: 60 },
  hero: {
    backgroundColor: "#fff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    height: 240,
    marginBottom: 16,
  },
  heroImage: { width: "100%", height: "100%", borderRadius: 20 },
  noImage: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F0EB",
    gap: 6,
  },
  noImageText: { color: theme.colors.muted, fontSize: 12 },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.textPrimary,
    marginTop: 4,
  },
  brand: { fontSize: 14, color: theme.colors.textSecondary, marginTop: 2 },
  quantity: { fontSize: 12, color: theme.colors.muted, marginTop: 2 },
  contribBadge: {
    alignSelf: "flex-start",
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E8F1E5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  contribText: {
    color: theme.colors.primary,
    fontWeight: "700",
    fontSize: 11,
  },
  scoreRow: { flexDirection: "row", gap: 10, marginTop: 18, marginBottom: 6 },
  scoreTile: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6,
  },
  scoreLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  scoreDot: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  scoreValue: { color: "#fff", fontSize: 20, fontWeight: "900" },
  scoreCaption: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    textAlign: "center",
    minHeight: 26,
  },

  section: { marginTop: 18 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.textPrimary,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textPrimary,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  chip: {
    backgroundColor: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipText: { fontSize: 12, color: theme.colors.textPrimary },
  allergenChip: {
    backgroundColor: "#FEEBE6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#F5CBBE",
  },
  allergenText: {
    fontSize: 12,
    color: theme.colors.danger,
    fontWeight: "700",
  },
  nutrTable: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
  },
  nutrRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  nutrLabel: { fontSize: 13, color: theme.colors.textSecondary },
  nutrValue: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    fontWeight: "700",
  },
  barcodeFooter: {
    marginTop: 24,
    textAlign: "center",
    color: theme.colors.muted,
    fontSize: 11,
  },
});
