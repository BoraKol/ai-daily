// View Statistics Service - Tracks real view counts in Firestore
import { db } from './firebase';
import {
    doc,
    getDoc,
    setDoc,
    increment,
    collection,
    getDocs,
    writeBatch
} from 'firebase/firestore';

const VIEWS_COLLECTION = 'news_views';

// Increment view count for a news item
export async function incrementViewCount(newsId: string): Promise<number> {
    try {
        const docRef = doc(db, VIEWS_COLLECTION, newsId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            // Increment existing count
            await setDoc(docRef, {
                count: increment(1),
                lastViewed: new Date().toISOString()
            }, { merge: true });

            return (docSnap.data().count || 0) + 1;
        } else {
            // Create new document with count 1
            await setDoc(docRef, {
                count: 1,
                createdAt: new Date().toISOString(),
                lastViewed: new Date().toISOString()
            });

            return 1;
        }
    } catch (error) {
        console.error('Error incrementing view count:', error);
        return 0;
    }
}

// Get view count for a single news item
export async function getViewCount(newsId: string): Promise<number> {
    try {
        const docRef = doc(db, VIEWS_COLLECTION, newsId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data().count || 0;
        }

        return 0;
    } catch (error) {
        console.error('Error getting view count:', error);
        return 0;
    }
}

// Get view counts for multiple news items
export async function getViewCounts(newsIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};

    try {
        // Initialize all with 0
        newsIds.forEach(id => { counts[id] = 0; });

        // Fetch all documents in the collection
        const querySnapshot = await getDocs(collection(db, VIEWS_COLLECTION));

        querySnapshot.forEach((doc) => {
            if (newsIds.includes(doc.id)) {
                counts[doc.id] = doc.data().count || 0;
            }
        });

        return counts;
    } catch (error) {
        console.error('Error getting view counts:', error);
        return counts;
    }
}

// Check if Firebase is properly configured
export function isFirebaseConfigured(): boolean {
    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
    return Boolean(projectId && projectId.length > 0);
}
