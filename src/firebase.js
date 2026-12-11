import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAVrtGz0518rVO6lvHb67i3lwHq4rvyehg",
  authDomain: "arcane-table-dnd.firebaseapp.com",
  projectId: "arcane-table-dnd",
  storageBucket: "arcane-table-dnd.firebasestorage.app",
  messagingSenderId: "155848196322",
  appId: "1:155848196322:web:b29acf2182de5bf3251ebb",
  measurementId: "G-FZ2PCVZD6P"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const appId = typeof __app_id !== 'undefined' ? __app_id : 'dnd-vtt-companion-default';
