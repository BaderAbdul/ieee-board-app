import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs } from 'firebase/firestore';

// Handle CORS for requests coming from Google Apps Script
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, collectionName, id, data, secretKey } = body;

    // Optional secret key check if configured
    const expectedSecret = process.env.SHEETS_SYNC_SECRET || 'ieee-sheets-secret-2026';
    if (secretKey && secretKey !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized: Invalid secret key' }, { status: 401 });
    }

    if (!collectionName) {
      return NextResponse.json({ error: 'Missing collectionName' }, { status: 400 });
    }

    // Handle full pull export from web app to sheet
    if (action === 'GET_ALL') {
      const querySnapshot = await getDocs(collection(db, collectionName));
      const items = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return NextResponse.json({ success: true, items }, {
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }

    if (!id && action !== 'CREATE') {
      return NextResponse.json({ error: 'Missing document ID' }, { status: 400 });
    }

    const docRef = doc(db, collectionName, id || data.id);

    if (action === 'DELETE') {
      await deleteDoc(docRef);
    } else if (action === 'UPDATE' || action === 'EDIT') {
      await updateDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString()
      });
    } else {
      // CREATE or UPSERT
      await setDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    }

    return NextResponse.json(
      { success: true, message: `Successfully synced ${collectionName}` },
      { headers: { 'Access-Control-Allow-Origin': '*' } }
    );
  } catch (error: any) {
    console.error('Sheets Sync API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } }
    );
  }
}
