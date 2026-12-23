import type { APIRoute } from 'astro';
import { db } from '../../../lib/firebase-admin';
import { del } from '@vercel/blob';

// Mark this API route as server-rendered (not static)
export const prerender = false;

const SONGS_COLLECTION = 'songPdfs';

// DELETE - Delete a song PDF
export const DELETE: APIRoute = async ({ params }) => {
    try {
        const id = params.id;
        if (!id) {
            return new Response(JSON.stringify({ error: 'Song ID is required' }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        }

        const songRef = db.collection(SONGS_COLLECTION).doc(id);
        const songSnap = await songRef.get();

        if (!songSnap.exists) {
            return new Response(JSON.stringify({ error: 'Song PDF not found' }), {
                status: 404,
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        }

        const songData = songSnap.data();
        
        // Delete the PDF file from Vercel Blob if it's a Vercel Blob URL
        if (songData?.pdfUrl) {
            try {
                // Vercel Blob URLs contain 'blob.vercel-storage.com'
                if (songData.pdfUrl.includes('blob.vercel-storage.com')) {
                    await del(songData.pdfUrl);
                }
                // Also handle legacy Firebase Storage URLs (they won't be deleted, just logged)
                else if (songData.pdfUrl.includes('storage.googleapis.com') || 
                         songData.pdfUrl.includes('firebasestorage.googleapis.com')) {
                    console.log('Legacy Firebase Storage URL found, skipping blob deletion:', songData.pdfUrl);
                }
            } catch (blobError) {
                console.error('Error deleting file from Vercel Blob:', blobError);
                // Continue with Firestore deletion even if Blob deletion fails
            }
        }

        // Delete the document from Firestore
        await songRef.delete();

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    } catch (error) {
        console.error('Error deleting song PDF:', error);
        return new Response(JSON.stringify({ error: 'Failed to delete song PDF' }), {
            status: 500,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
};
