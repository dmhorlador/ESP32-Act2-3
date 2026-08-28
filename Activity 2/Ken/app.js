// ============================================================
// Smart Environment Monitor - Dashboard Logic
// Works the same way on all 5 dashboards (pink/blue/green/purple/orange).
// Requires firebase-config.js to be loaded BEFORE this file.
//
// Firebase data structure expected:
//   environment/{date}/{time}/{date,time,float,int,string,timestamp}
//   control/{collecting,interval}
// ============================================================

const MAX_PREVIOUS_ROWS = 50;

const firebaseStatusEl = document.getElementById('firebase-status');
const collectionStatusEl = document.getElementById('collection-status');
const messageAreaEl = document.getElementById('message-area');
const tableBodyEl = document.getElementById('data-table-body');
const intervalInputEl = document.getElementById('interval-input');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const logoutBtn = document.getElementById('logout-btn');
const datePickerEl = document.getElementById('date-picker');

const latestFloatEl = document.getElementById('latest-float');
const latestIntEl = document.getElementById('latest-int');
const latestStringEl = document.getElementById('latest-string');

let db = null;
let firebaseReady = false;
let lastEnvironmentData = null;

function setFirebaseStatus(connected, text) {
  firebaseStatusEl.textContent = 'Firebase Status: ' + text;
  firebaseStatusEl.className = 'status-badge ' + (connected ? 'status-connected' : 'status-error');
}

function setCollectionStatus(active) {
  if (active === true) {
    collectionStatusEl.textContent = 'Collection: Active';
    collectionStatusEl.className = 'status-badge status-active';
  } else if (active === false) {
    collectionStatusEl.textContent = 'Collection: Stopped';
    collectionStatusEl.className = 'status-badge status-stopped';
  } else {
    collectionStatusEl.textContent = 'Collection: Unknown';
    collectionStatusEl.className = 'status-badge status-unknown';
  }
}

function showMessage(text) {
  messageAreaEl.textContent = text || '';
}

function todayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function formatFloat(value) {
  const num = Number(value);
  return isNaN(num) ? value : num.toFixed(2);
}

// ---------------- Firebase init + auth guard ----------------
function initFirebase() {
  try {
    if (typeof firebaseConfig === 'undefined' ||
        !firebaseConfig.apiKey ||
        firebaseConfig.apiKey.indexOf('YOUR_') === 0) {
      setFirebaseStatus(false, 'Not Connected (missing configuration)');
      showMessage('Please fill in firebase-config.js with your real Firebase project values.');
      return;
    }

    firebase.initializeApp(firebaseConfig);
    db = firebase.database();
    firebaseReady = true;
    setFirebaseStatus(true, 'Connected');

    // Auth guard: only show data once a user is logged in.
    // If not logged in, send them to the login page.
    firebase.auth().onAuthStateChanged(function (user) {
      if (!user) {
        window.location.href = 'login.html';
        return;
      }
      listenForEnvironment();
      listenForControl();
    });
  } catch (err) {
    setFirebaseStatus(false, 'Not Connected (error)');
    showMessage('Firebase error: ' + err.message);
  }
}

logoutBtn.addEventListener('click', function () {
  firebase.auth().signOut().then(function () {
    window.location.href = 'login.html';
  });
});

// ---------------- Latest reading ----------------
function updateLatestReading(data) {
  if (!data) {
    latestFloatEl.textContent = '--';
    latestIntEl.textContent = '--';
    latestStringEl.textContent = '--';
    return;
  }

  const dateKeys = Object.keys(data).sort();
  const latestDate = dateKeys[dateKeys.length - 1];
  const times = data[latestDate];
  const timeKeys = Object.keys(times).sort();
  const latestTime = timeKeys[timeKeys.length - 1];
  const rec = times[latestTime];

  latestFloatEl.textContent = formatFloat(rec.float);
  latestIntEl.textContent = (rec.int !== undefined) ? rec.int : '--';
  latestStringEl.textContent = rec.string || '--';
}

// ---------------- Previous readings (by selected date) ----------------
function renderRows(records) {
  tableBodyEl.innerHTML = '';

  if (!records || records.length === 0) {
    return;
  }

  records.forEach(function (rec) {
    const tr = document.createElement('tr');

    const dateTd = document.createElement('td');
    dateTd.textContent = rec.date || '-';

    const timeTd = document.createElement('td');
    timeTd.textContent = rec.time || '-';

    const floatTd = document.createElement('td');
    floatTd.textContent = formatFloat(rec.float);

    const intTd = document.createElement('td');
    intTd.textContent = (rec.int !== undefined) ? rec.int : '-';

    const stringTd = document.createElement('td');
    stringTd.textContent = rec.string || '-';

    tr.appendChild(dateTd);
    tr.appendChild(timeTd);
    tr.appendChild(floatTd);
    tr.appendChild(intTd);
    tr.appendChild(stringTd);

    tableBodyEl.appendChild(tr);
  });
}

function updatePreviousReadings(data, selectedDate) {
  if (!selectedDate) {
    showMessage('Select a date to view readings.');
    renderRows([]);
    return;
  }

  if (!data || !data[selectedDate]) {
    showMessage('No records found for ' + selectedDate + '.');
    renderRows([]);
    return;
  }

  const times = data[selectedDate];
  const records = Object.keys(times).map(function (t) {
    const rec = times[t];
    return {
      date: rec.date || selectedDate,
      time: rec.time || t,
      float: rec.float,
      int: rec.int,
      string: rec.string
    };
  });

  // Newest first (time strings are formatted HH-MM-SS so they sort correctly)
  records.sort(function (a, b) {
    return b.time.localeCompare(a.time);
  });

  showMessage('');
  renderRows(records.slice(0, MAX_PREVIOUS_ROWS));
}

// ---------------- Firebase listeners ----------------
function listenForEnvironment() {
  db.ref('environment').on('value', function (snapshot) {
    const data = snapshot.val();
    lastEnvironmentData = data;
    updateLatestReading(data);
    updatePreviousReadings(data, datePickerEl.value);
  }, function (error) {
    if (error.code === 'PERMISSION_DENIED') {
      setFirebaseStatus(false, 'Permission Denied');
      showMessage('Permission denied. Check your Realtime Database Rules.');
    } else {
      setFirebaseStatus(false, 'Error reading data');
      showMessage('Error: ' + error.message);
    }
  });
}

function listenForControl() {
  db.ref('control').on('value', function (snapshot) {
    const val = snapshot.val();
    if (!val) {
      setCollectionStatus(null);
      return;
    }
    setCollectionStatus(!!val.collecting);
    if (typeof val.interval === 'number' && document.activeElement !== intervalInputEl) {
      intervalInputEl.value = val.interval;
    }
  });
}

datePickerEl.addEventListener('change', function () {
  updatePreviousReadings(lastEnvironmentData, datePickerEl.value);
});

// ---------------- Start / Stop collection ----------------
function startCollection() {
  if (!firebaseReady) {
    showMessage('Cannot start: Firebase is not connected.');
    return;
  }
  let interval = parseInt(intervalInputEl.value, 10);
  if (isNaN(interval) || interval < 1) {
    interval = 10;
    intervalInputEl.value = 10;
  }

  db.ref('control').update({
    collecting: true,
    interval: interval
  }).then(function () {
    showMessage('Collection started with interval ' + interval + ' seconds.');
  }).catch(function (err) {
    showMessage('Failed to start collection: ' + err.message);
  });
}

function stopCollection() {
  if (!firebaseReady) {
    showMessage('Cannot stop: Firebase is not connected.');
    return;
  }
  db.ref('control').update({
    collecting: false
  }).then(function () {
    showMessage('Collection stopped.');
  }).catch(function (err) {
    showMessage('Failed to stop collection: ' + err.message);
  });
}

startBtn.addEventListener('click', startCollection);
stopBtn.addEventListener('click', stopCollection);

// ---------------- Init ----------------
datePickerEl.value = todayDateString();
initFirebase();
