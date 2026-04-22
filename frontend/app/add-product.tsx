import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { theme } from "../src/theme";

export default function AddProduct() {
  const { barcode: initialBarcode } = useLocalSearchParams<{
    barcode?: string;
  }>();
  const router = useRouter();
  const [barcode, setBarcode] = useState(initialBarcode || "");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [quantity, setQuantity] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [categories, setCategories] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!barcode.trim() || !name.trim()) {
      Alert.alert("Missing info", "Barcode and product name are required.");
      return;
    }
    setSubmitting(true);
    try {
      const product = await api.contribute({
        barcode: barcode.trim(),
        name: name.trim(),
        brand: brand.trim() || undefined,
        quantity: quantity.trim() || undefined,
        ingredients_text: ingredients.trim() || undefined,
        categories: categories
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
      });
      router.replace({
        pathname: "/product/[barcode]",
        params: { barcode: product.barcode },
      });
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not submit");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} testID="add-product-screen">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            testID="close-add-btn"
            onPress={() => router.back()}
            style={styles.iconBtn}
          >
            <Ionicons name="close" size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Contribute</Text>
          <View style={styles.iconBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Add a missing product</Text>
          <Text style={styles.subheading}>
            Help the community by contributing product data. Required fields
            are marked *
          </Text>

          <Field label="Barcode *">
            <TextInput
              testID="field-barcode"
              value={barcode}
              onChangeText={setBarcode}
              style={styles.input}
              placeholder="e.g. 3017620422003"
              placeholderTextColor={theme.colors.muted}
              keyboardType="number-pad"
            />
          </Field>
          <Field label="Product name *">
            <TextInput
              testID="field-name"
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholder="e.g. Organic Almond Butter"
              placeholderTextColor={theme.colors.muted}
            />
          </Field>
          <Field label="Brand">
            <TextInput
              testID="field-brand"
              value={brand}
              onChangeText={setBrand}
              style={styles.input}
              placeholder="e.g. Whole Earth"
              placeholderTextColor={theme.colors.muted}
            />
          </Field>
          <Field label="Quantity">
            <TextInput
              testID="field-quantity"
              value={quantity}
              onChangeText={setQuantity}
              style={styles.input}
              placeholder="e.g. 250g"
              placeholderTextColor={theme.colors.muted}
            />
          </Field>
          <Field label="Ingredients">
            <TextInput
              testID="field-ingredients"
              value={ingredients}
              onChangeText={setIngredients}
              multiline
              numberOfLines={4}
              style={[styles.input, styles.textarea]}
              placeholder="e.g. Roasted almonds 100%"
              placeholderTextColor={theme.colors.muted}
            />
          </Field>
          <Field label="Categories (comma separated)">
            <TextInput
              testID="field-categories"
              value={categories}
              onChangeText={setCategories}
              style={styles.input}
              placeholder="e.g. spreads, nut butters"
              placeholderTextColor={theme.colors.muted}
            />
          </Field>

          <TouchableOpacity
            testID="submit-contribute-btn"
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={submit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={18} color="#fff" />
                <Text style={styles.submitText}>Submit product</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  topTitle: { fontSize: 16, fontWeight: "800", color: theme.colors.textPrimary },
  content: { padding: 16, paddingBottom: 50 },
  heading: {
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  subheading: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  field: { marginBottom: 14 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  textarea: { height: 100, textAlignVertical: "top" },
  submitBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
  },
  submitText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});
