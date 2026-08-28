// ============================================================
// Login page logic - Firebase Email/Password Authentication
// Requires firebase-config.js loaded before this file.
// ============================================================

const statusEl = document.getElementById('firebase-status');
const formEl = document.getElementById('login-form');
const emailEl = document.getElementById('email');
const passwordEl = document.getElementById('password');
const messageEl = document.getElementById('login-message');

function setStatus(connected, text) {
  statusEl.textContent = 'Firebase Status: ' + text;
  statusEl.className = 'status-badge ' + (connected ? 'status-connected' : 'status-error');
}

try {
  if (typeof firebaseConfig === 'undefined' ||
      !firebaseConfig.apiKey ||
      firebaseConfig.apiKey.indexOf('YOUR_') === 0) {
    setStatus(false, 'Not Connected (missing configuration)');
    messageEl.textContent = 'Please fill in firebase-config.js with your real Firebase project values.';
  } else {
    firebase.initializeApp(firebaseConfig);
    setStatus(true, 'Connected');

    // If already logged in, skip straight to the dashboard
    firebase.auth().onAuthStateChanged(function (user) {
      if (user) {
        window.location.href = 'index.html';
      }
    });
  }
} catch (err) {
  setStatus(false, 'Not Connected (error)');
  messageEl.textContent = 'Firebase error: ' + err.message;
}

formEl.addEventListener('submit', function (e) {
  e.preventDefault();

  const email = emailEl.value.trim();
  const password = passwordEl.value;

  if (!email || !password) {
    messageEl.textContent = 'Please enter both email and password.';
    return;
  }

  messageEl.textContent = 'Signing in...';

  firebase.auth().signInWithEmailAndPassword(email, password)
    .then(function () {
      window.location.href = 'index.html';
    })
    .catch(function (err) {
      messageEl.textContent = 'Login failed: ' + err.message;
    });
});
