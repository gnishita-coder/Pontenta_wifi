import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  PermissionsAndroid,
  Platform,
} from "react-native";

export default function App() {
  const [data, setData] = useState<any>(null);

  // 🔑 Ask for Android permissions (needed on Android 10+)
  useEffect(() => {
    const requestPermissions = async () => {
      if (Platform.OS === "android") {
        try {
          const granted = await PermissionsAndroid.request(
            "android.permission.NEARBY_WIFI_DEVICES",
            {
              title: "Nearby WiFi Permission",
              message:
                "App needs access to nearby WiFi devices to fetch data from Arduino.",
              buttonNeutral: "Ask Me Later",
              buttonNegative: "Cancel",
              buttonPositive: "OK",
            }
          );
          console.log("📡 Permission result:", granted);
        } catch (err) {
          console.warn("⚠️ Permission request failed:", err);
        }
      }
    };
    requestPermissions();
  }, []);

  const fetchData = async () => {
    console.log("👉 Button clicked, starting fetch...");

    try {
      const response = await fetch("http://192.168.2.19/"); // Arduino IP
      console.log("✅ Response received, status:", response.status);

      const text = await response.text();
      console.log("📦 Raw response from Arduino:", text);

      let json;
      try {
        json = JSON.parse(text);
        console.log("✅ Parsed JSON:", json);
      } catch (e) {
        console.error("❌ JSON parse error:", e);
        return;
      }

      setData(json);
    } catch (error) {
      console.error("❌ Fetch error:", error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Portenta C33 + UWB</Text>

      <TouchableOpacity style={styles.button} onPress={fetchData}>
        <Text style={styles.buttonText}>Get UWB Data</Text>
      </TouchableOpacity>

      {data && (
        <View style={styles.card}>
          <Text>Distance: {data.uwb_distance} m</Text>
          <Text>Status: {data.status}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
  },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 20 },
  button: {
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  card: {
    marginTop: 20,
    padding: 10,
    backgroundColor: "#eee",
    borderRadius: 8,
  },
});
