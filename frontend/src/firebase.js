import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth"; // Import Firebase Auth


const firebaseConfig = {
  apiKey: "AIzaSyC0786ErljtzyQ6zhmyzhG9yyet2vHoa_I",
  authDomain: "q-easy-d5675.firebaseapp.com",
  databaseURL: "https://q-easy-d5675-default-rtdb.firebaseio.com/",
  projectId: "q-easy-d5675",
  storageBucket: "q-easy-d5675.firebasestorage.app",
  messagingSenderId: "684375568161",
  appId: "1:684375568161:web:b185b95b7e315e807b9860",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app); 
