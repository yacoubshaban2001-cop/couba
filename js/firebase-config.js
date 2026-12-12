// إعدادات الربط مع مشروع Firebase الخاص بك
const firebaseConfig = {
    apiKey: "AIzaSyCIQHvo-k7y9TEw3H50sYc0bZPhSNarE60",
    authDomain: "couba-store.firebaseapp.com",
    projectId: "couba-store",
    storageBucket: "couba-store.firebasestorage.app",
    messagingSenderId: "747817791064",
    appId: "1:747817791064:web:ec7292b0c12f39eae42d"
};

// تهيئة Firebase والوصول لقاعدة البيانات ونظام الدخول
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();