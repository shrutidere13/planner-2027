// Firebase web config for the planner's OWN Firebase project.
// Paste the values from Firebase console → Project settings → Your apps → Web app.
// These values are public by design; access is controlled by Firestore security rules.
export const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};

// The admin's Google account. The admin adds and removes people on the People page.
// Must match the email in firestore.rules.
export const adminEmails = ["shrutidere013@gmail.com"];

// The Cafe Hopping journal's Firebase project. The admin can copy those cafes into their planner.
export const cafeHoppingProject = "cafe-hopping-c3483";

// Free USDA FoodData Central key, used to look up the nutrition of ingredients in the meal planner.
// It only reads public food data. Get a new one any time at https://fdc.nal.usda.gov/api-key-signup
export const fdcApiKey = "QW6BhDkbP7GhtrRGNHhCMwFWRbpW8Hh8cKz8wCbJ";
