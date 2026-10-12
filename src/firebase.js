import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDATFwA9r0Vnp5hp7leS2SajKazWa4H5sg",
  authDomain: "thysseril-family.firebaseapp.com",
  projectId: "thysseril-family",
  storageBucket: "thysseril-family.appspot.com",
  appId: "1:601259026944:web:deb7f967d67a1f287746e5",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);