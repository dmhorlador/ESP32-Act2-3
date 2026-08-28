# Smart Environment Monitor
### ESP32 + Firebase Realtime Database + Web Dashboards

A beginner-friendly IoT project. An ESP32 board sends sample environmental
data to a Firebase Realtime Database, and 5 web dashboards (different color
themes) show that data live, with Start/Stop and interval controls, a
**Latest Reading** panel, a **Previous Readings** table you can browse by
date, and a **login page** (Firebase email/password authentication) that
protects each dashboard.

Data is stored under a readable path — `environment/{date}/{time}` — instead
of random auto-generated keys, so you can browse it directly in the Firebase
console.

```
ESP32 --(WiFi)--> Firebase Realtime Database <--(listens live)-- Web Dashboard
```

---

## 1. Project Overview

- The ESP32 connects to WiFi and to Firebase.
- It checks a "control" value in Firebase to know whether it should be
  collecting data, and how often.
- When collecting is ON, it generates a sample reading (float, integer,
  string) with the current date/time and uploads it to Firebase.
- Any of the 5 web dashboards can view the data live, and can also press
  Start/Stop or change the interval — this updates the control values in
  Firebase, which the ESP32 reads on its next loop.

## 2. System Architecture

```
        WiFi                 Internet                Browser
ESP32 ----------> Firebase Realtime Database <---------------- Dashboard
 (writes data,        (stores data +               (reads data live,
  reads control)         control flags)              writes control)
```

## 3. Required Hardware

- 1x ESP32 development board (any standard ESP32 DevKit)
- USB cable
- Computer with Arduino IDE

## 4. Required Software

- [Arduino IDE](https://www.arduino.cc/en/software) (2.x recommended)
- ESP32 board support installed in Arduino IDE
- Firebase ESP32 library: **"Firebase ESP32 Client" by Mobizt** (installable
  from Arduino Library Manager)
- A free [Firebase](https://firebase.google.com/) account
- Any modern web browser (Chrome, Edge, Firefox)
- (Optional) a simple local web server, e.g. VS Code "Live Server" extension,
  or Python's `python -m http.server`

---

## 5. Firebase Setup (step by step)

1. **Create a Firebase project**
   - Go to https://console.firebase.google.com
   - Click **Add project**, give it a name (e.g. `smart-environment-monitor`)
   - Finish the wizard (Google Analytics is optional, you can disable it)

2. **Enable Realtime Database**
   - In the left menu, go to **Build → Realtime Database**
   - Click **Create Database**
   - Choose a location, then start in **Test mode** (we will set rules
     manually in step 5 below)

3. **Find the Firebase Database URL**
   - After creating the database, you'll see the URL at the top, something
     like:
     `https://smart-environment-monitor-xxxxx-default-rtdb.firebaseio.com/`
   - Copy this — you'll need it for both the ESP32 code and the website.

4. **Find the Web API Key**
   - Go to **Project settings** (gear icon, top left) → **General**
   - Scroll to **Your apps** → click the **</> (Web)** icon to register a
     web app (nickname doesn't matter, no need for Firebase Hosting)
   - Firebase will show you a `firebaseConfig` object containing:
     `apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`,
     `messagingSenderId`, `appId`
   - Copy all of these values — you'll paste them into `firebase-config.js`
     in every dashboard folder.

5. **Enable Email/Password sign-in**
   - Go to **Build → Authentication**
   - Click **Get Started** if this is your first time here
   - Go to the **Sign-in method** tab → click **Email/Password** → **Enable** → **Save**
   - You can now create an account two ways:
     - **Option A (recommended for the account owner):** Go to the **Users**
       tab → **Add user** → enter an email and password directly in
       Firebase Console
     - **Option B:** Open any dashboard's `signup.html` page and register
       with your name, email, and password right from the website —
       this creates the account for you automatically

6. **Configure Realtime Database Rules (for TESTING only)**

   Go to **Realtime Database → Rules** and use the rules provided in
   `firebase/firebase-rules.json`:

   ```json
   {
     "rules": {
       ".read": true,
       ".write": true
     }
   }
   ```

   > ⚠️ **WARNING — DEVELOPMENT/TESTING RULES ONLY**
   > These rules allow ANYONE on the internet to read and write your
   > database. This is fine for learning/testing, but **must NOT be used in
   > a production system.**
   >
   > Since this project now has a login page, you can optionally switch to
   > the stricter rules in `firebase/firebase-rules-authenticated.json`
   > once login is working. Those rules require `auth != null`, which is
   > satisfied both by a dashboard user who has logged in, and by the
   > ESP32 (which authenticates anonymously). This is a better setup than
   > the fully-open test rules, though still simpler than a full
   > production security review.

7. **Put credentials into the ESP32 code**
   - Open `esp32/smart_environment_monitor.ino`
   - At the top, fill in the `CONFIGURATION` section:
     - `WIFI_SSID`
     - `WIFI_PASSWORD`
     - `FIREBASE_DATABASE_URL` (the URL from step 3, without the trailing slash)
     - `FIREBASE_API_KEY` (the `apiKey` value from step 4)

8. **Upload the ESP32 code**
   - Open the `.ino` file in Arduino IDE
   - Install the library: **Sketch → Include Library → Manage Libraries →
     search "Firebase ESP32 Client" by Mobizt → Install**
   - Select your board: **Tools → Board → ESP32 Dev Module** (or your exact
     board)
   - Select the correct COM port
   - Click **Upload**

9. **Open Serial Monitor**
   - **Tools → Serial Monitor**, set baud rate to **115200**
   - You should see:
     ```
     Connecting to WiFi...
     WiFi connected
     IP address: 192.168.x.x
     Firebase connected
     Time synchronized
     Sending data...
     Date: 2026-08-06
     Time: 17-17-16
     Float: 27.55
     Integer: 0
     String: value_00000
     Data uploaded successfully
     ```

10. **Verify data appears in Firebase**
   - In Firebase Console → Realtime Database → Data tab, you should see an
     `environment` node filling up with new entries, and a `control` node
     with `collecting` and `interval`.

---

## 6. Website Setup

1. Open **each** dashboard folder (`dashboard-pink`, `dashboard-blue`,
   `dashboard-green`, `dashboard-purple`, `dashboard-orange`)
2. Open `firebase-config.js` in each folder and replace the placeholders
   with the SAME Firebase config values you copied in Firebase Setup step 4:

   ```js
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT.firebaseapp.com",
     databaseURL: "YOUR_DATABASE_URL",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT.appspot.com",
     messagingSenderId: "YOUR_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

   Tip: Since all 5 dashboards use the same Firebase project, you can fill
   in one `firebase-config.js` and copy it into the other 4 folders.

3. Each dashboard folder now includes a `login.html` page. Opening
   `index.html` directly will automatically redirect you to `login.html`
   if you aren't signed in yet.

## 7. How to Sign Up / Log In

**First time / creating an account:**
- Open any dashboard's `signup.html` (or click "Sign up" on the login page)
- Enter your Full Name, Email, and Password (min 6 characters), confirm the
  password, and click **Sign Up**
- You'll be signed in automatically and redirected to `index.html`
- Note: Firebase Authentication doesn't have a dedicated "name" field —
  your name is saved as the account's `displayName` behind the scenes

**Returning / already have an account:**
- Open any dashboard's `login.html` (or just open `index.html` — it will
  redirect you there automatically if you're not logged in)
- Enter your email and password → click **Login**
- A **Logout** button appears in the header once signed in

All 5 dashboards share the same login/sign-up, since they use the same
Firebase project — the same email/password (or account you sign up with on
any one dashboard) works on all of them, though you'll need to log in
separately on each dashboard folder since they're separate pages.

## 8. How to Run the Dashboards

- Easiest: just double-click `index.html` inside any dashboard folder to
  open it in your browser.
- If your browser blocks scripts when opened directly as a file, run a
  simple local server instead, e.g. from inside a dashboard folder:
  ```
  python -m http.server 8080
  ```
  then open `http://localhost:8080` in your browser.
- Repeat for any/all of the 5 dashboard folders — they can even be open at
  the same time, all showing the same live data.

## 9. How to Test Firebase (without the ESP32)

Use `firebase/sample-data.json`:

1. In Firebase Console → Realtime Database → Data tab
2. Click the **⋮ (three dots)** menu near the top → **Import JSON**
3. Select `firebase/sample-data.json`
4. Open any dashboard — you should immediately see the sample rows in the
   table.

## 10. How to Test the ESP32

1. Complete Firebase Setup and ESP32 Setup above
2. Open Serial Monitor at 115200 baud
3. Confirm WiFi connects, Firebase connects, and data uploads are logged
4. Open any dashboard and confirm new rows appear automatically every
   ~10 seconds (or your configured interval) without refreshing the page

## 11. How to Change the Collection Interval

- On any dashboard, change the number in the **Collection Interval**
  input (in seconds) and click **Start Collection**.
- This writes the new value to `control/interval` in Firebase.
- The ESP32 reads `control/interval` on every loop and uses it to decide
  how long to wait between readings.
- Default interval is **10 seconds**. You can also change the default
  directly in the ESP32 code (`DEFAULT_INTERVAL_SECONDS`).

## 12. How "Start Collection" Works

- Sets `control/collecting = true` and `control/interval` to the value in
  the input box.
- Dashboard status changes to **"Collection: Active"**.
- The ESP32 checks `control/collecting` before each reading — when `true`,
  it generates and uploads a new record.

## 13. How "Stop Collection" Works

- Sets `control/collecting = false`.
- Dashboard status changes to **"Collection: Stopped"**.
- The ESP32 sees `collecting = false` and skips uploading new data (it
  keeps checking the control value so it can resume when you click Start
  again).

> Note: The ESP32 checks the control flag once per loop, so there can be a
> short delay (up to one interval cycle) between clicking a button and the
> ESP32 reacting — this is expected with Firebase polling.

## 14. Firebase Database Structure

```
{
  "environment": {
    "2026-08-19": {
      "09-00-00": {
        "date": "2026-08-19",
        "time": "09-00-00",
        "float": 27.55,
        "int": 0,
        "string": "value_00000",
        "timestamp": 1786136400000
      },
      "09-00-10": { ... }
    },
    "2026-08-20": {
      "08-30-00": { ... }
    }
  },
  "control": {
    "collecting": true,
    "interval": 10
  }
}
```

Data is stored under a **readable path** — `environment/{date}/{time}` —
instead of a random auto-generated key, so you can browse straight to a
specific day and time directly in the Firebase console.

- **Latest Reading** (shown on every dashboard) is found by taking the
  highest date key, then the highest time key within it — this works
  because `YYYY-MM-DD` and `HH-MM-SS` both sort correctly as plain text.
  Only Float, Integer, and String are displayed in this panel.
- **Previous Readings** are fetched by reading the `environment/{date}`
  node for whichever date is selected in the date picker, then sorted
  newest-first and capped at the latest 50 rows for that day. This table
  does show Date and Time, along with Float, Integer, and String.

## 15. Troubleshooting

| Problem | Solution |
|---|---|
| Serial Monitor shows "WiFi connection failed" | Double-check `WIFI_SSID` / `WIFI_PASSWORD`, make sure it's a 2.4GHz network (ESP32 doesn't support 5GHz) |
| Serial Monitor shows Firebase errors | Double-check `FIREBASE_DATABASE_URL` and `FIREBASE_API_KEY`, confirm Realtime Database is enabled |
| Dashboard shows "Firebase Status: Not Connected" | Check `firebase-config.js` values are filled in correctly (no leftover `YOUR_...` placeholders) |
| Dashboard shows "No records found" | Make sure ESP32 has uploaded data, or import `sample-data.json` |
| Dashboard shows "Permission denied" | Check your Realtime Database Rules match `firebase/firebase-rules.json` |
| Table doesn't update automatically | Check your internet connection; confirm the Firebase project/URL matches on both ESP32 and website |
| Data uploads but interval doesn't change | Make sure you clicked **Start Collection** after changing the interval number — the value is only saved when you click Start |
| Login page shows "Login failed: ..." | Double-check the email/password match an existing account. If you don't have one yet, use `signup.html` to create one, or add a user in Firebase Console → Authentication → Users. Make sure Email/Password sign-in is Enabled under Sign-in method. |
| Sign up page shows "Sign up failed: ..." | Common causes: password under 6 characters, email already registered (use Login instead), or Email/Password sign-in not yet Enabled in Firebase Console. |
| Keeps redirecting back to login.html after logging in | Make sure `firebase-config.js` is filled in correctly and identical across all dashboard folders — a mismatched config can cause the auth session not to be recognized. |
| Latest Reading / Previous Readings stay empty | Confirm ESP32 has uploaded at least one record, or import `sample-data.json`. Also check the date picker — Previous Readings only shows records for the selected date. |

---

## Project Structure

```
smart-environment-monitor/
├── README.md
├── esp32/
│   └── smart_environment_monitor.ino
├── firebase/
│   ├── firebase-rules.json                (test-mode rules)
│   ├── firebase-rules-authenticated.json  (optional stricter rules)
│   ├── README-RULES.txt
│   └── sample-data.json
├── dashboard-pink/
│   ├── index.html       (dashboard - requires login)
│   ├── login.html        (login page)
│   ├── signup.html       (create account page)
│   ├── style.css
│   ├── app.js             (dashboard logic)
│   ├── login.js           (login logic)
│   ├── signup.js          (sign-up logic)
│   └── firebase-config.js
├── dashboard-blue/      (same 7 files)
├── dashboard-green/     (same 7 files)
├── dashboard-purple/    (same 7 files)
└── dashboard-orange/    (same 7 files)
```

Enjoy building! 🎉
