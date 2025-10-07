// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
// Replace these values with your actual Firebase config from the console
const firebaseConfig = {
  apiKey: "AIzaSyC31hB76zuzxTzeXaG3pZK8CJuaSAwTNtA",
  authDomain: "pm-ajay-test3.firebaseapp.com",
  projectId: "pm-ajay-test3",
  storageBucket: "pm-ajay-test3.firebasestorage.app",
  messagingSenderId: "871978568049",
  appId: "1:871978568049:web:488b9e816cbeceff2c0ed0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;