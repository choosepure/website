import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api, ProductSummary } from "../../src/api";
import ProductCard from "../../src/components/ProductCard";
import { theme } from "../../src/theme";

export default function SearchScreen() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const seqRef = useRef(0);

  const runSearch = async () => {
    const query = q.trim();
    if (!query) return;
    Keyboard.dismiss();
    const mySeq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const data = await api.search(query);
      if (mySeq === seqRef.current) setResults(data);
    } catch (e: any) {
      if (mySeq === seqRef.current) setError(e?.message || "Search failed");
    } finally {
      if (mySeq === seqRef.current) setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} testID="search-screen" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Search</Text>
          <Text style={styles.subtitle}>
            Find food products by name or brand
          </Text>
          <View style={styles.searchBar}>
            <Ionicons
              name="search-outline"
              size={20}
              color={theme.colors.textSecondary}
            />
            <TextInput
              testID="search-input"
              value={q}
              onChangeText={setQ}
              onSubmitEditing={runSearch}
              placeholder="e.g. nutella, oat milk, coke..."
              placeholderTextColor={theme.colors.muted}
              style={styles.input}
              returnKeyType="search"
              autoCorrect={false}
            />
            {q ? (
              <TouchableOpacity
                testID="search-clear"
                onPress={() => {
                  setQ("");
                  setResults([]);
                  setHasSearched(false);
                }}
              >
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={theme.colors.muted}
                />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            testID="search-submit"
            style={styles.searchBtn}
            onPress={runSearch}
            activeOpacity={0.85}
          >
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={results}
          keyExtractor={(i, idx) => i.barcode + "-" + idx}
          renderItem={({ item }) => <ProductCard product={item} />}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            loading ? (
              <View style={styles.empty}>
                <ActivityIndicator color={theme.colors.primary} />
              </View>
            ) : error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : hasSearched ? (
              <View style={styles.empty}>
                <Ionicons
                  name="search-outline"
                  size={36}
                  color={theme.colors.muted}
                />
                <Text style={styles.emptyText}>No products found</Text>
              </View>
            ) : (
              <View style={styles.empty}>
                <Ionicons
                  name="leaf-outline"
                  size={36}
                  color={theme.colors.secondary}
                />
                <Text style={styles.emptyText}>
                  Type a query above to start exploring
                </Text>
              </View>
            )
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 14,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.textPrimary,
    padding: 0,
  },
  searchBtn: {
    marginTop: 10,
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  searchBtnText: { color: "#fff", fontWeight: "700" },
  list: { padding: 16, paddingTop: 16, paddingBottom: 40 },
  empty: { alignItems: "center", gap: 10, padding: 40 },
  emptyText: { color: theme.colors.textSecondary },
  errorText: {
    color: theme.colors.danger,
    textAlign: "center",
    marginTop: 20,
  },
});
