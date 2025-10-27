import React, { useEffect, useState } from "react";
import { View, Text, Vibration, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import Tts from "react-native-tts";

export default function App() {
  // Anchor configuration - update these IPs to match your devices
  const [anchors, setAnchors] = useState([
    { 
      id: "anchor1", 
      eui: "82175BD5A99AE29B", 
      name: "Anchor A",
      url: "http://192.168.249.38",
      lastDistance: null,
      lastSeen: null,
      status: "disconnected",
      loading: false
    },
    { 
      id: "anchor2", 
      eui: "84237CC1F219A1BC", 
      name: "Anchor B",
      url: "http://192.168.249.38",
      lastDistance: null,
      lastSeen: null,
      status: "disconnected",
      loading: false
    }
  ]);

  const [lastNotification, setLastNotification] = useState({time: 0, anchorId: ""});
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    Tts.setDefaultLanguage('en-US');
    Tts.speak("UWB location system started");

    let interval;
    if (scanning) {
      interval = setInterval(checkAnchors, 2000);
    }

    return () => clearInterval(interval);
  }, [scanning]);

  const checkAnchors = async () => {
    const updatedAnchors = [...anchors];
    
    for (let i = 0; i < updatedAnchors.length; i++) {
      let anchor = {...updatedAnchors[i]};
      anchor.loading = true;
      updatedAnchors[i] = anchor;
      setAnchors(updatedAnchors);
      
      try {
        // Add timestamp to URL to prevent caching
        const res = await fetch(`${anchor.url}?t=${Date.now()}`, {
          timeout: 5000
        });
        
        if (res.ok) {
          const data = await res.json();
          anchor.lastDistance = data.distance;
          anchor.lastSeen = Date.now();
          anchor.status = "connected";
          anchor.loading = false;
          
          console.log(`Anchor ${anchor.name}: ${data.distance}m`);
          
          // Check if within 50cm radius
          if (data.distance < 0.5) {
            // Prevent spamming notifications
            if (Date.now() - lastNotification.time > 10000 || 
                lastNotification.anchorId !== anchor.id) {
              Vibration.vibrate([0, 500, 200, 500]);
              Tts.speak(`You are near ${anchor.name}`);
              setLastNotification({time: Date.now(), anchorId: anchor.id});
            }
          }
        } else {
          anchor.status = "error";
          anchor.loading = false;
          console.log(`HTTP error for ${anchor.name}: ${res.status}`);
        }
      } catch (err) {
        console.log(`Error fetching ${anchor.name}:`, err.message);
        anchor.status = "error";
        anchor.loading = false;
      }
      
      updatedAnchors[i] = {...anchor};
      setAnchors(updatedAnchors);
    }
  };

  const toggleScanning = () => {
    setScanning(!scanning);
    if (!scanning) {
      Tts.speak("Scanning resumed");
    } else {
      Tts.speak("Scanning paused");
    }
  };

  const testNotification = (anchor) => {
    Vibration.vibrate([0, 500, 200, 500]);
    Tts.speak(`Test notification for ${anchor.name}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📡 UWB Location Awareness</Text>
      
      <View style={styles.controls}>
        <Text style={styles.status}>Status: {scanning ? "Scanning..." : "Paused"}</Text>
        <TouchableOpacity 
          style={[styles.button, scanning ? styles.buttonPause : styles.buttonResume]}
          onPress={toggleScanning}
        >
          <Text style={styles.buttonText}>
            {scanning ? "Pause Scanning" : "Resume Scanning"}
          </Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.anchorList}>
        {anchors.map((anchor, index) => (
          <View key={index} style={[
            styles.anchorItem, 
            anchor.status === "connected" ? styles.connected : styles.error
          ]}>
            <View style={styles.anchorHeader}>
              <Text style={styles.anchorName}>{anchor.name}</Text>
              <View style={styles.statusIndicator}>
                {anchor.loading ? (
                  <ActivityIndicator size="small" color="#0000ff" />
                ) : (
                  <View style={[
                    styles.statusDot,
                    anchor.status === "connected" ? styles.connectedDot : styles.errorDot
                  ]} />
                )}
                <Text style={styles.statusText}>{anchor.status}</Text>
              </View>
            </View>
            
            <Text style={styles.anchorUrl}>{anchor.url}</Text>
            
            {anchor.lastDistance !== null ? (
              <View>
                <Text style={styles.distance}>
                  Distance: <Text style={styles.distanceValue}>{anchor.lastDistance.toFixed(2)}</Text> meters
                </Text>
                <Text style={styles.lastSeen}>
                  Last seen: {new Date(anchor.lastSeen).toLocaleTimeString()}
                </Text>
              </View>
            ) : (
              <Text style={styles.noData}>No distance data received</Text>
            )}
            
            <TouchableOpacity 
              style={styles.testButton}
              onPress={() => testNotification(anchor)}
            >
              <Text style={styles.testButtonText}>Test Notification</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
      
      <View style={styles.footer}>
        <Text style={styles.helpText}>
          Troubleshooting: Check that anchors are powered on and connected to WiFi
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f0f4f8'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#2c3e50'
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    padding: 15,
    backgroundColor: 'white',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  status: {
    fontSize: 16,
    fontWeight: '600'
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  buttonPause: {
    backgroundColor: '#e74c3c'
  },
  buttonResume: {
    backgroundColor: '#2ecc71'
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold'
  },
  anchorList: {
    flex: 1,
    marginBottom: 15
  },
  anchorItem: {
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  connected: {
    borderLeftWidth: 5,
    borderLeftColor: '#2ecc71'
  },
  error: {
    borderLeftWidth: 5,
    borderLeftColor: '#e74c3c'
  },
  anchorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  anchorName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5
  },
  connectedDot: {
    backgroundColor: '#2ecc71'
  },
  errorDot: {
    backgroundColor: '#e74c3c'
  },
  statusText: {
    fontSize: 14,
    textTransform: 'capitalize'
  },
  anchorUrl: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 10
  },
  distance: {
    fontSize: 16,
    marginBottom: 5
  },
  distanceValue: {
    fontWeight: 'bold',
    color: '#2980b9'
  },
  lastSeen: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 10
  },
  noData: {
    fontSize: 14,
    color: '#95a5a6',
    fontStyle: 'italic',
    marginBottom: 10
  },
  testButton: {
    padding: 10,
    backgroundColor: '#3498db',
    borderRadius: 5,
    alignSelf: 'flex-start'
  },
  testButtonText: {
    color: 'white',
    fontWeight: '600'
  },
  footer: {
    padding: 10,
    backgroundColor: '#f39c12',
    borderRadius: 5
  },
  helpText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 12
  }
});