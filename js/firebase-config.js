const firebaseConfig = {
  apiKey: "AIzaSyCIQHvo-k7y9TEw3H50sYcObZPhSNarE60",
  authDomain: "couba-store.firebaseapp.com",
  projectId: "couba-store",
  storageBucket: "couba-store.firebasestorage.app",
  messagingSenderId: "747817791064",
  appId: "1:747817791064:web:ec7292b0c12f39eaeae42d"
};

if (typeof firebase !== "undefined" && (!firebase.apps || firebase.apps.length === 0)) {
  firebase.initializeApp(firebaseConfig);
}
