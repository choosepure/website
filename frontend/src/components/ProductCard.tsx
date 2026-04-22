import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";
import { ProductSummary } from "../api";
import { theme, nutriColor, novaColor } from "../theme";

type Props = {
  product: ProductSummary;
  onPress?: () => void;
};

const VALID = new Set(["a", "b", "c", "d", "e"]);

export function NutriBadge({ grade }: { grade?: string | null }) {
  const g = (grade || "").toLowerCase();
  if (!VALID.has(g)) return null;
  return (
    <View
      testID={`nutri-badge-${g.toUpperCase()}`}
      style={[styles.badge, { backgroundColor: nutriColor(g) }]}
    >
      <Text style={styles.badgeText}>Nutri {g.toUpperCase()}</Text>
    </View>
  );
}

export function NovaBadge({ nova }: { nova?: number | null }) {
  if (!nova || nova < 1 || nova > 4) return null;
  return (
    <View
      testID={`nova-badge-${nova}`}
      style={[styles.badge, { backgroundColor: novaColor(nova) }]}
    >
      <Text style={styles.badgeText}>NOVA {nova}</Text>
    </View>
  );
}

export function EcoBadge({ grade }: { grade?: string | null }) {
  const g = (grade || "").toLowerCase();
  if (!VALID.has(g)) return null;
  return (
    <View
      testID={`eco-badge-${g.toUpperCase()}`}
      style={[styles.badge, { backgroundColor: nutriColor(g) }]}
    >
      <Text style={styles.badgeText}>Eco {g.toUpperCase()}</Text>
    </View>
  );
}

export default function ProductCard({ product, onPress }: Props) {
  const router = useRouter();
  const go =
    onPress ||
    (() =>
      router.push({
        pathname: "/product/[barcode]",
        params: { barcode: product.barcode },
      }));

  return (
    <TouchableOpacity
      testID={`product-card-${product.barcode}`}
      activeOpacity={0.7}
      style={styles.card}
      onPress={go}
    >
      <View style={styles.imageWrap}>
        {product.image_url ? (
          <Image
            source={{ uri: product.image_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.placeholderText}>No image</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.title}>
          {product.name}
        </Text>
        {product.brand ? (
          <Text numberOfLines={1} style={styles.brand}>
            {product.brand}
          </Text>
        ) : null}
        {product.quantity ? (
          <Text numberOfLines={1} style={styles.qty}>
            {product.quantity}
          </Text>
        ) : null}
        <View style={styles.badges}>
          <NutriBadge grade={product.nutriscore} />
          <NovaBadge nova={product.nova_group} />
          <EcoBadge grade={product.ecoscore} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  imageWrap: {
    width: 76,
    height: 76,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.background,
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEEDE7",
  },
  placeholderText: { fontSize: 10, color: theme.colors.muted },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: "700", color: theme.colors.textPrimary },
  brand: { fontSize: 12, color: theme.colors.textSecondary },
  qty: { fontSize: 11, color: theme.colors.muted, marginBottom: 4 },
  badges: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});
