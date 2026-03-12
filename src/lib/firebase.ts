import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
    apiKey: "AIzaSyDbtjdZrKrQ-is9kV1qprgErfofsMflfgQ",
    authDomain: "motorgadi-4575b.firebaseapp.com",
    projectId: "motorgadi-4575b",
    storageBucket: "motorgadi-4575b.firebasestorage.app",
    messagingSenderId: "665690402517",
    appId: "1:665690402517:web:1de6dd42f63a31f8f6fc5c",
    measurementId: "G-1CVXZ6QWFY"
};

// Initialize Firebase
console.log("Firebase Init - Project ID:", firebaseConfig.projectId);
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
// const analytics = getAnalytics(app);

