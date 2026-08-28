/*
  ============================================================
  Smart Environment Monitor - ESP32 Firmware
  ============================================================
  What this does:
    1. Connects to WiFi
    2. Connects to Firebase Realtime Database (anonymous auth)
    3. Syncs real date/time over the internet (NTP)
    4. Reads a "control" flag from Firebase to know whether it
       should be collecting data, and how often (interval)
    5. Generates a sample environmental reading (float, int,
       string) and uploads it to Firebase under a readable
       date/time path (not a random hash key)
    6. Prints status messages to the Serial Monitor

  Required Library (install via Arduino Library Manager):
    "Firebase ESP32 Client" by Mobizt

  Board setting: Tools > Board > ESP32 Dev Module (or your board)
  ============================================================
*/

#include <WiFi.h>
#include <time.h>
#include <FirebaseESP32.h>

// ============================================================
//                     CONFIGURATION
// ============================================================
// Fill in your own values below. Do NOT commit real credentials
// to a public repository.

#define WIFI_SSID              "YOUR_WIFI_SSID"
#define WIFI_PASSWORD          "YOUR_WIFI_PASSWORD"

// Example: https://your-project-default-rtdb.firebaseio.com
#define FIREBASE_DATABASE_URL  "YOUR_DATABASE_URL"

// The "Web API Key" from Firebase Project Settings > General
#define FIREBASE_API_KEY       "YOUR_API_KEY"

// Default collection interval in seconds. Can be overridden live
// from Firebase (control/interval) once the dashboard sets it.
#define DEFAULT_INTERVAL_SECONDS  10

// ============================================================
//                  END OF CONFIGURATION
// ============================================================

FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

unsigned long lastSendTime = 0;
int currentIntervalSeconds = DEFAULT_INTERVAL_SECONDS;
bool isCollecting = true;
int sampleCounter = 0;

// ---------------- WiFi ----------------
void connectWiFi() {
  Serial.println("Connecting to WiFi...");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }

  Serial.println();
  Serial.println("WiFi connected");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

// ---------------- Time (NTP) ----------------
void syncTime() {
  // UTC time; adjust the two offset values below for your timezone if needed
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");

  Serial.print("Syncing time");
  struct tm timeinfo;
  int attempts = 0;
  while (!getLocalTime(&timeinfo) && attempts < 20) {
    Serial.print(".");
    delay(500);
    attempts++;
  }
  Serial.println();
  Serial.println("Time synchronized");
}

String getDateString() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo)) {
    return "0000-00-00";
  }
  char buf[11];
  strftime(buf, sizeof(buf), "%Y-%m-%d", &timeinfo);
  return String(buf);
}

String getTimeString() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo)) {
    return "00-00-00";
  }
  char buf[9];
  strftime(buf, sizeof(buf), "%H-%M-%S", &timeinfo);
  return String(buf);
}

unsigned long long getTimestampMillis() {
  time_t now;
  time(&now);
  return (unsigned long long)now * 1000ULL;
}

// ---------------- Firebase ----------------
// Uses Firebase Anonymous Authentication so writes carry a valid
// auth token. This works even if the Realtime Database Rules are
// later tightened to require "auth != null" (see firebase-rules
// files) - anonymous auth still satisfies that check, and so does
// a website user who is logged in with email/password.
void connectFirebase() {
  config.database_url = FIREBASE_DATABASE_URL;
  config.api_key = FIREBASE_API_KEY;

  if (Firebase.signUp(&config, &auth, "", "")) {
    Serial.println("Firebase auth OK (anonymous)");
  } else {
    Serial.println("Firebase auth failed: " + String(config.signer.signupError.message.c_str()));
  }

  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  Serial.print("Waiting for Firebase to be ready");
  while (!Firebase.ready()) {
    Serial.print(".");
    delay(300);
  }
  Serial.println();
  Serial.println("Firebase connected");
}

// Reads control/collecting and control/interval from Firebase.
// If they don't exist yet, this will create them with defaults.
void readControlValues() {
  if (Firebase.getBool(fbdo, "/control/collecting")) {
    isCollecting = fbdo.boolData();
  } else {
    // Node might not exist yet - create it with a default value
    Firebase.setBool(fbdo, "/control/collecting", true);
    isCollecting = true;
  }

  if (Firebase.getInt(fbdo, "/control/interval")) {
    int val = fbdo.intData();
    if (val > 0) {
      currentIntervalSeconds = val;
    }
  } else {
    Firebase.setInt(fbdo, "/control/interval", DEFAULT_INTERVAL_SECONDS);
    currentIntervalSeconds = DEFAULT_INTERVAL_SECONDS;
  }
}

// Generates a sample reading and uploads it to Firebase under a
// READABLE path: /environment/{date}/{time}
// (instead of an auto-generated hash key) so the data is easy to
// browse directly in the Firebase console.
void sendSampleData() {
  String dateStr = getDateString();
  String timeStr = getTimeString();

  // ---- Generate sample / simulated environmental data ----
  // Replace this with real sensor readings if you add hardware sensors.
  float floatValue = 25.0 + (float)(sampleCounter % 10) + 0.55;
  int intValue = sampleCounter % 100;
  String stringValue = "value_" + String(sampleCounter) + "0000";

  FirebaseJson json;
  json.set("date", dateStr);
  json.set("time", timeStr);
  json.set("float", floatValue);
  json.set("int", intValue);
  json.set("string", stringValue);
  json.set("timestamp", (double)getTimestampMillis());

  Serial.println("Sending data...");
  Serial.println("Date: " + dateStr);
  Serial.println("Time: " + timeStr);
  Serial.println("Float: " + String(floatValue));
  Serial.println("Integer: " + String(intValue));
  Serial.println("String: " + stringValue);

  String path = "/environment/" + dateStr + "/" + timeStr;

  if (Firebase.setJSON(fbdo, path.c_str(), json)) {
    Serial.println("Data uploaded successfully");
  } else {
    Serial.println("Data upload FAILED: " + fbdo.errorReason());
  }

  sampleCounter++;
}

// ---------------- Setup / Loop ----------------
void setup() {
  Serial.begin(115200);
  delay(500);

  connectWiFi();
  syncTime();
  connectFirebase();
  readControlValues();

  lastSendTime = millis();
}

void loop() {
  if (!Firebase.ready()) {
    delay(500);
    return;
  }

  // Check the control flag/interval on every loop so the website
  // can start/stop collection and change interval at any time.
  readControlValues();

  unsigned long elapsedSeconds = (millis() - lastSendTime) / 1000;

  if (isCollecting) {
    if (elapsedSeconds >= (unsigned long)currentIntervalSeconds) {
      sendSampleData();
      lastSendTime = millis();
    }
  } else {
    // Collection stopped - just wait, keep checking control value
    static unsigned long lastStoppedMessage = 0;
    if (millis() - lastStoppedMessage > 5000) {
      Serial.println("Collection stopped (waiting for Start Collection)...");
      lastStoppedMessage = millis();
    }
  }

  delay(500);
}
