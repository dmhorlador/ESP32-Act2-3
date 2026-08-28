# ESP32 Wi-Fi Manager + Ocean Blue theme + Firebase Realtime Database

Same Wi-Fi Manager and LED control as the other themed folders, plus: every
time the LED is turned ON or OFF, the ESP32 writes the new state (and a
timestamp) to a Firebase Realtime Database, so you can watch it live from
the Firebase console, another app, or a second ESP32 reading the same path.

## 1. Create a Firebase project

1. Go to https://console.firebase.google.com and create a new project
   (Google Analytics is optional, you can skip it).
2. In the left menu, go to **Build > Realtime Database** and click
   **Create Database**. Choose a region and start in **test mode** for now
   (you can lock down security rules later).
3. Copy the database URL shown at the top, e.g.
   `https://your-project-default-rtdb.firebaseio.com` — you'll need the
   host part (without `https://`) for `DATABASE_URL` in the sketch.

## 2. Get a Web API Key

1. In the Firebase console, go to **Project settings** (gear icon) >
   **General**.
2. Under "Your apps", if you don't have a Web app yet, click the `</>`
   icon to register one (you don't need to add the Firebase SDK snippet
   to anything, just registering it is enough).
3. Copy the **Web API Key** shown there — this goes into `API_KEY` in the
   sketch.

## 3. Create a user for the ESP32 to sign in as

1. Go to **Build > Authentication > Sign-in method** and enable the
   **Email/Password** provider.
2. Go to the **Users** tab and click **Add user**. Use any email/password
   you like (it doesn't need to be a real inbox) — this is just the
   ESP32's login for talking to your database.
3. Put that same email and password into `USER_EMAIL` and `USER_PASSWORD`
   in the sketch.

## 4. Install the Firebase library

In Arduino IDE's Library Manager, search for **Firebase ESP Client** by
**Mobizt** and install it. This also pulls in the `addons/TokenHelper.h`
and `addons/RTDBHelper.h` headers the sketch uses for debug logging.

## 5. Fill in the sketch

Open `ESP_WebServer_OceanBlue_Firebase.ino` and edit these four lines near
the top with the values from steps 1–3:

```cpp
#define API_KEY "YOUR_FIREBASE_WEB_API_KEY"
#define DATABASE_URL "YOUR_PROJECT-default-rtdb.firebaseio.com"
#define USER_EMAIL "your_email@example.com"
#define USER_PASSWORD "your_password"
```

## 6. Upload and run

Same as the other themes:

1. Upload the `data` folder with **Upload LittleFS to Pico/ESP8266/ESP32**
   (Serial Monitor must be closed).
2. Upload the sketch.
3. Open Serial Monitor at 115200 baud, connect to the `ESP-WIFI-MANAGER`
   access point, and submit your home network's SSID/password/IP/gateway
   at `192.168.4.1` as usual.
4. Once it reconnects in station mode, it will also sign in to Firebase.
   Watch the Serial Monitor for `Firebase signed in successfully.`
5. Turn the LED on/off from the web page. In the Firebase console, go to
   **Realtime Database > Data** and watch `/led/state` and
   `/led/lastChangedMillis` update in real time.

## Notes

- If Wi-Fi connects but Firebase sign-in fails (bad credentials, no
  internet route, etc.), the sketch prints a warning and keeps running
  normally — the local web server and LED control still work, it just
  skips the cloud sync.
- Test-mode database rules allow anyone with the URL to read/write. Before
  leaving this running long-term, tighten the rules under
  **Realtime Database > Rules**, e.g. requiring `auth != null`.
- To sync more than the LED, add more `Firebase.RTDB.set...()` calls
  anywhere in the sketch — e.g. sensor readings, uptime, or Wi-Fi signal
  strength (`WiFi.RSSI()`).
