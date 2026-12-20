// Firebase web config for the planner's OWN Firebase project.
// These values are public by design; access is controlled by Firestore security rules.
export const firebaseConfig = {
  apiKey: "AIzaSyAHKTnKFtz-b9cpIvuQja4qjpMgsXi9Nuw",
  authDomain: "planner-2027-93d45.firebaseapp.com",
  projectId: "planner-2027-93d45",
  storageBucket: "planner-2027-93d45.firebasestorage.app",
  messagingSenderId: "643625995666",
  appId: "1:643625995666:web:b7879429eb30b50360c54b"
};

// The admin's Google account. The admin adds and removes people on the People page.
// Must match the email in firestore.rules.
export const adminEmails = ["shrutidere013@gmail.com"];

// The Cafe Hopping journal's Firebase project. The admin can copy those cafes into their planner.
export const cafeHoppingProject = "cafe-hopping-c3483";

// Free USDA FoodData Central key, used to look up the nutrition of ingredients in the meal planner.
// It only reads public food data. Get a new one any time at https://fdc.nal.usda.gov/api-key-signup
export const fdcApiKey = "QW6BhDkbP7GhtrRGNHhCMwFWRbpW8Hh8cKz8wCbJ";
