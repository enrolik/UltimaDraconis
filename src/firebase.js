import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBzHj3RhtE1061mk8Qn9Z5bkiqAIJ63FhQ",
  authDomain: "ultimadraconis.firebaseapp.com",
  projectId: "ultimadraconis",
  storageBucket: "ultimadraconis.firebasestorage.app",
  messagingSenderId: "663193228024",
  appId: "1:663193228024:web:66e59d2ddd79d76759a10d",
  measurementId: "G-TL7TCM6Z59"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const appId = typeof __app_id !== 'undefined' ? __app_id : 'dnd-vtt-companion-default';
