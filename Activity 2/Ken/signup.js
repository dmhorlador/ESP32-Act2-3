// ============================================================
// Sign Up page logic - Firebase Email/Password Registration
// Requires firebase-config.js loaded before this file.
//
// Note: Firebase Authentication does not have a built-in "name"
// field on its own - we save the full name as the user's
// "displayName" using updateProfile() right after the account
// is created.
// ============================================================

const statusEl = document.getElementById('firebase-status');
const formEl = document.getElementById('signup-form');
const nameEl = document.getElementById('name');
const emailEl = document.getElementById('email');
const passwordEl = document.getElementById('password');
const confirmPasswordEl = document.getElementById('confirm-password');
const messageEl = document.getElementById('signup-message');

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
  }
} catch (err) {
  setStatus(false, 'Not Connected (error)');
  messageEl.textContent = 'Firebase error: ' + err.message;
}

formEl.addEventListener('submit', function (e) {
  e.preventDefault();

  const name = nameEl.value.trim();
  const email = emailEl.value.trim();
  const password = passwordEl.value;
  const confirmPassword = confirmPasswordEl.value;

  if (!name || !email || !password || !confirmPassword) {
    messageEl.textContent = 'Please fill in all fields.';
    return;
  }

  if (password !== confirmPassword) {
    messageEl.textContent = 'Passwords do not match.';
    return;
  }

  if (password.length < 6) {
    messageEl.textContent = 'Password must be at least 6 characters.';
    return;
  }

  messageEl.textContent = 'Creating account...';

  firebase.auth().createUserWithEmailAndPassword(email, password)
    .then(function (result) {
      return result.user.updateProfile({ displayName: name });
    })
    .then(function () {
      window.location.href = 'index.html';
    })
    .catch(function (err) {
      messageEl.textContent = 'Sign up failed: ' + err.message;
    });
});
