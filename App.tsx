// import React, { useEffect, useState } from "react";
// import { View, Text, Button, FlatList, TouchableOpacity, PermissionsAndroid, Platform } from "react-native";
// import { BleManager } from "react-native-ble-plx";

// const manager = new BleManager();

// export default function App() {
//   const [devices, setDevices] = useState([]);
//   const [connectedDevice, setConnectedDevice] = useState(null);

//   const startScan = async () => {
//     setDevices([]);

//     if (Platform.OS === "android" && Platform.Version >= 23) {
//       await PermissionsAndroid.requestMultiple([
//         PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//         PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
//         PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
//       ]);
//     }

//     manager.startDeviceScan(null, null, (error, device) => {
//       if (error) {
//         console.log("Scan error:", error);
//         return;
//       }

//       if (device && device.name) {
//         setDevices((prev) => {
//           if (!prev.find((d) => d.id === device.id)) return [...prev, device];
//           return prev;
//         });
//       }
//     });

//     setTimeout(() => manager.stopDeviceScan(), 10000);
//   };

//   const connectToDevice = async (device) => {
//     try {
//       const connected = await manager.connectToDevice(device.id);
//       setConnectedDevice(connected);
//       console.log("✅ Connected to:", connected.name);
//     } catch (error) {
//       console.log("Connection error:", error);
//     }
//   };

//   useEffect(() => {
//     startScan();
//     return () => manager.destroy();
//   }, []);

//   return (
//     <View style={{ flex: 1, padding: 20, paddingVertical: 100, backgroundColor: "white" }}>
//       <Text style={{ fontSize: 20, fontWeight: "bold" }}>Nearby BLE Devices</Text>
//       <Button title="🔄 Scan Again" onPress={startScan} />
//       <FlatList
//         data={devices}
//         keyExtractor={(item) => item.id}
//         renderItem={({ item }) => (
//           <TouchableOpacity onPress={() => connectToDevice(item)}>
//             <Text style={{ padding: 20, borderBottomWidth: 1 }}>
//               {item.name || "Unnamed"} ({item.id})
//             </Text>
//           </TouchableOpacity>
//         )}
//       />

//       {connectedDevice && (
//         <View style={{ marginTop: 20 }}>
//           <Text style={{ color: "green" }}>✅ Connected to {connectedDevice.name}</Text>
//         </View>
//       )}
//     </View>
//   );
// }




// Import React and hooks for state and lifecycle management
import React, { useEffect, useState } from "react";

// Import React Native components for UI, touch handling, permissions, and platform detection
import {
  View,
  Text,
  Button,
  FlatList,
  TouchableOpacity,
  PermissionsAndroid,
  Platform,
} from "react-native";

// Import BLE manager from react-native-ble-plx for Bluetooth Low Energy operations
import { BleManager } from "react-native-ble-plx";

// Import Buffer to handle base64 encoding/decoding (used for BLE data)
import { Buffer } from "buffer";

// Create a BLE manager instance to handle BLE operations
const manager = new BleManager();

// Define UUIDs for the UWB device service and characteristics
const UWB_SERVICE_UUID = "12345678-1234-5678-1234-56789abcdef0"; // main UWB service UUID
const CMD_CHAR_UUID = "12345678-1234-5678-1234-56789abcdef1";    // characteristic to send commands
const DATA_CHAR_UUID = "12345678-1234-5678-1234-56789abcdef2";   // characteristic to receive data

// Main App component
export default function App() {
  // State to store discovered BLE devices
  const [devices, setDevices] = useState([]);
  
  // State to store the currently connected BLE device
  const [connectedDevice, setConnectedDevice] = useState(null);

  // Function to start scanning for nearby BLE devices
  const startScan = async () => {
    setDevices([]); // Clear previously discovered devices

    // Request necessary permissions on Android (location and BLE)
    if (Platform.OS === "android" && Platform.Version >= 23) {
      await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);
    }

    // Start scanning for devices
    manager.startDeviceScan(null, null, (error, device) => {
      if (error) {
        console.log("Scan error:", error); // Log scanning errors
        return;
      }

      // Only add devices with a name
      if (device && device.name) {
        setDevices((prev) => {
          // Avoid duplicates
          if (!prev.find((d) => d.id === device.id)) {
            return [...prev, device];
          }
          return prev;
        });
      }
    });

    // Automatically stop scanning after 10 seconds
    setTimeout(() => manager.stopDeviceScan(), 10000);
  };

  // Run scan once when the component mounts and clean up on unmount
  useEffect(() => {
    startScan();           // Start scanning on mount
    return () => manager.destroy(); // Destroy BLE manager on unmount
  }, []);

  // Function to connect to a selected BLE device
  const connectToDevice = async (device) => {
    try {
      const connected = await manager.connectToDevice(device.id); // Connect to device
      await connected.discoverAllServicesAndCharacteristics();   // Discover all services and characteristics
      setConnectedDevice(connected);                             // Save connected device in state
      console.log("✅ Connected to:", connected.name);

      // Subscribe to notifications from the data characteristic
      connected.monitorCharacteristicForService(
        UWB_SERVICE_UUID,
        DATA_CHAR_UUID,
        (error, char) => {
          if (error) {
            console.log("Notify error:", error);
            return;
          }
          if (char?.value) {
            // Decode base64 data from the device to UTF-8
            const msg = Buffer.from(char.value, "base64").toString("utf-8");
            console.log("📩 From board:", msg);
          }
        }
      );
    } catch (error) {
      console.log("Connection error:", error);
    }
  };

  // Function to send commands to the connected BLE device
  const sendCommand = async (cmd) => {
    if (!connectedDevice) return; // Do nothing if no device is connected
    try {
      await connectedDevice.writeCharacteristicWithResponseForService(
        UWB_SERVICE_UUID,
        CMD_CHAR_UUID,
        Buffer.from(cmd, "utf-8").toString("base64") // Encode command to base64
      );
      console.log("📤 Sent:", cmd);
    } catch (error) {
      console.log("Write error:", error);
    }
  };

  // Render UI
  return (
    <View style={{ flex: 1, padding: 20, paddingVertical: 100, backgroundColor: "white" }}>
      <Text style={{ fontSize: 20, fontWeight: "bold" }}>Nearby BLE Devices</Text>

      {/* Button to start scanning again */}
      <Button title="🔄 Scan Again" onPress={startScan} />

      {/* List of discovered BLE devices */}
      <FlatList
        data={devices}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => connectToDevice(item)}>
            <Text style={{ padding: 20, borderBottomWidth: 1 }}>
              {item.name || "Unnamed"} ({item.id})
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* If a device is connected, show control buttons */}
      {connectedDevice && (
        <View style={{ marginTop: 20 }}>
          <Text style={{ color: "green" }}>✅ Connected to {connectedDevice.name}</Text>
          {/* Send commands to turn LED on/off or perform UWB test */}
          <Button title="LED ON" onPress={() => sendCommand("LED:ON")} />
          <Button title="LED OFF" onPress={() => sendCommand("LED:OFF")} />
          <Button title="UWB Test" onPress={() => sendCommand("UWB:REQ")} />
        </View>
      )}
    </View>
  );
}
