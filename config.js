// ============================================================
//  הגדרות Firebase — זה הקובץ היחיד שצריך לערוך!
//  החלף את כל הערכים עם PASTE_ בערכים מהפרויקט שלך ב-Firebase.
//  הסבר מלא ב-README.md, שלבים 1–3.
//  הערכים האלה אינם סודיים (הם מופיעים בכל אפליקציית ווב),
//  אבל את קובץ ה-Service Account אסור לשים כאן או בריפו!
// ============================================================
globalThis.APP_CONFIG = {
  firebase: {
    apiKey: "AIzaSyBY4eKTImvRyqTL1BapPFvUVOHe9LGi74E",
    authDomain: "reading-group-8bd05.firebaseapp.com",
    projectId: "reading-group-8bd05",
    storageBucket: "reading-group-8bd05.firebasestorage.app",
    messagingSenderId: "955066839703",
    appId: "1:955066839703:web:a64462d960b57f5cfcefd2"
  },
  // מפתח VAPID: Firebase Console → Project settings → Cloud Messaging
  // → Web configuration → Web Push certificates → Generate key pair
  vapidKey: "BFRllKdO6flziW0xphGojGDsa6CPkoOpbARnIWIakSaHPuDA-I8JKmiCoPYR41_RBqGtrFpkupfh9D4KHXmxMkg"
};
