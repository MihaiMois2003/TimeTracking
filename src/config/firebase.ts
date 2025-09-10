// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDucTq0hx34JC473EJUvC3DPmJyPzdRbt0",
  authDomain: "timetracking-56537.firebaseapp.com",
  projectId: "timetracking-56537",
  storageBucket: "timetracking-56537.firebasestorage.app",
  messagingSenderId: "154034033469",
  appId: "1:154034033469:web:1bc522df9e706fe13e6b54",
  measurementId: "G-T0ENXJ79SH",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export default app;
