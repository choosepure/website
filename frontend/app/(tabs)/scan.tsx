import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  Animated,
  Easing,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { theme } from "../../src/theme";

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [manual, setManual] = useState("");
  const [useManual, setUseManual] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const lineAnim = useRef(new Animated.Value(0)).current;

  // Reset scan state & camera when tab gains focus
  useFocusEffect(
    React.useCallback(() => {
      setScanned(false);
      setIsActive(true);
      return () => {
        setIsActive(false);
      };
    }, [])
  );

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(lineAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(lineAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [lineAnim]);

  const handleResult = (code: string) => {
    if (!code) return;
    setScanned(true);
    setIsActive(false);
    router.push({
      pathname: "/product/[barcode]",
      params: { barcode: code },
    });
  };

  const isWeb = Platform.OS === "web";

  return (
    <SafeAreaView style={styles.container} testID="scan-screen" edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Scan</Text>
        <Text style={styles.subtitle}>Point at any product barcode</Text>
      </View>

      {!isWeb && !useManual ? (
        <View style={styles.cameraWrap}>
          {!permission ? (
            <View style={styles.permissionBox}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : !permission.granted ? (
            <View style={styles.permissionBox}>
              <Ionicons
                name="camera-outline"
                size={40}
                color={theme.colors.primary}
              />
              <Text style={styles.permTitle}>Camera access needed</Text>
              <Text style={styles.permText}>
                Allow camera access to scan barcodes on food products.
              </Text>
              <TouchableOpacity
                testID="grant-permission-btn"
                style={styles.primaryBtn}
                onPress={requestPermission}
              >
                <Text style={styles.primaryBtnText}>Grant permission</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="use-manual-btn"
                onPress={() => setUseManual(true)}
              >
                <Text style={styles.linkText}>Enter barcode manually</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {isActive ? (
                <CameraView
                  testID="camera-view"
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{
                    barcodeTypes: [
                      "ean13",
                      "ean8",
                      "upc_a",
                      "upc_e",
                      "code128",
                      "code39",
                      "qr",
                    ],
                  }}
                  onBarcodeScanned={
                    scanned ? undefined : ({ data }) => handleResult(data)
                  }
                />
              ) : (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]} />
              )}
              <View style={styles.overlay} pointerEvents="none">
                <View style={styles.scanFrame}>
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />
                  <Animated.View
                    style={[
                      styles.scanLine,
                      {
                        transform: [
                          {
                            translateY: lineAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, 240],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                </View>
                <Text style={styles.hintText}>
                  Align the barcode inside the frame
                </Text>
              </View>
              <View style={styles.footerRow}>
                <TouchableOpacity
                  testID="toggle-manual-btn"
                  style={styles.footerBtn}
                  onPress={() => setUseManual(true)}
                >
                  <Ionicons name="keypad-outline" size={18} color="#fff" />
                  <Text style={styles.footerBtnText}>Enter manually</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={styles.manualWrap}>
          {isWeb ? (
            <View style={styles.webNotice}>
              <Ionicons
                name="phone-portrait-outline"
                size={32}
                color={theme.colors.primary}
              />
              <Text style={styles.webNoticeTitle}>
                Camera scanning on mobile
              </Text>
              <Text style={styles.webNoticeText}>
                Barcode camera scanning works best on the mobile app. On web,
                enter a barcode manually below.
              </Text>
            </View>
          ) : null}
          <Text style={styles.manualLabel}>Barcode</Text>
          <TextInput
            testID="manual-barcode-input"
            value={manual}
            onChangeText={setManual}
            placeholder="e.g. 3017620422003"
            keyboardType="number-pad"
            style={styles.manualInput}
            placeholderTextColor={theme.colors.muted}
          />
          <TouchableOpacity
            testID="manual-lookup-btn"
            style={styles.primaryBtn}
            onPress={() => {
              const v = manual.trim();
              if (!v) {
                Alert.alert("Enter a barcode");
                return;
              }
              handleResult(v);
            }}
          >
            <Text style={styles.primaryBtnText}>Look up product</Text>
          </TouchableOpacity>
          {!isWeb ? (
            <TouchableOpacity
              testID="back-to-scan-btn"
              onPress={() => setUseManual(false)}
              style={{ marginTop: 14, alignItems: "center" }}
            >
              <Text style={styles.linkText}>Back to camera</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.samplesBox}>
            <Text style={styles.samplesTitle}>Try these sample barcodes</Text>
            {[
              { code: "3017620422003", name: "Nutella 400g" },
              { code: "5449000000996", name: "Coca-Cola 330ml" },
              { code: "3263859883713", name: "Evian 1.5L" },
            ].map((s) => (
              <TouchableOpacity
                key={s.code}
                testID={`sample-${s.code}`}
                style={styles.sampleRow}
                onPress={() => handleResult(s.code)}
              >
                <View>
                  <Text style={styles.sampleName}>{s.name}</Text>
                  <Text style={styles.sampleCode}>{s.code}</Text>
                </View>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={theme.colors.primary}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b0b0b" },
  header: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    backgroundColor: theme.colors.background,
  },
  title: { fontSize: 26, fontWeight: "800", color: theme.colors.textPrimary },
  subtitle: { fontSize: 13, color: theme.colors.textSecondary },
  cameraWrap: { flex: 1, backgroundColor: "#000", position: "relative" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  scanFrame: {
    width: 280,
    height: 240,
    borderRadius: 20,
    position: "relative",
    overflow: "hidden",
  },
  corner: {
    position: "absolute",
    width: 28,
    height: 28,
    borderColor: "#fff",
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 12,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 12,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 12,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 12,
  },
  scanLine: {
    position: "absolute",
    left: 10,
    right: 10,
    height: 2,
    top: 0,
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  hintText: {
    color: "#fff",
    marginTop: 18,
    fontSize: 13,
    fontWeight: "600",
  },
  footerRow: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  footerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  footerBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  permissionBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
    backgroundColor: theme.colors.background,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  permText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  primaryBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontWeight: "700" },
  linkText: { color: theme.colors.primary, fontWeight: "600", marginTop: 6 },
  manualWrap: {
    flex: 1,
    padding: 20,
    backgroundColor: theme.colors.background,
    gap: 10,
  },
  manualLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontWeight: "600",
    marginTop: 4,
  },
  manualInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  webNotice: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  webNoticeTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  webNoticeText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  samplesBox: {
    marginTop: 20,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  samplesTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  sampleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  sampleName: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textPrimary,
  },
  sampleCode: { fontSize: 11, color: theme.colors.textSecondary },
});
