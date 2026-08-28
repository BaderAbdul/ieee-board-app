import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCDeqFvgXIECnDZAYuHx8EhzuSveEN8AL4",
  authDomain: "ieee-managment-q.firebaseapp.com",
  projectId: "ieee-managment-q",
  storageBucket: "ieee-managment-q.firebasestorage.app",
  messagingSenderId: "275633921390",
  appId: "1:275633921390:web:77c9aed125c3145a4a757f"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function test() {
  try {
    const docRef = await addDoc(collection(db, 'projects'), {
      title: 'Test',
      goalId: 'Test',
      owner: '',
      deadline: 'Test',
      progress: 0,
      status: 'yellow',
      createdByEmail: '',
      createdByName: 'Unknown',
      createdAt: serverTimestamp()
    });
    console.log("Success: ", docRef.id);
  } catch (e) {
    console.error("Error adding document: ", e);
  }
}

test();
