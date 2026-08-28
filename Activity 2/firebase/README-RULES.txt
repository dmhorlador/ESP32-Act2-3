WARNING: firebase-rules.json contains DEVELOPMENT / TESTING RULES ONLY.

{
  "rules": {
    ".read": true,
    ".write": true
  }
}

These rules allow ANY user on the internet to read AND write to your
entire Firebase Realtime Database. This is fine while learning/testing
this project, but must NOT be used in a production system.

Before deploying for real use:
1. Enable Firebase Authentication.
2. Restrict rules to authenticated users, e.g.:

{
  "rules": {
    "environment": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "control": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}

See the main README.md, section 5, for full setup steps.
