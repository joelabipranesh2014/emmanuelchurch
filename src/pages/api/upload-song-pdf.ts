import type { APIRoute } from 'astro';
import { put } from '@vercel/blob';

// Mark this API route as server-rendered (not static)
export const prerender = false;

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// POST - Upload song PDF file to Vercel Blob
export const POST: APIRoute = async ({ request }) => {
    try {
        const formData = await request.formData();
        const file = formData.get('pdfFile') as File;
        const title = formData.get('title') as string;

        if (!file || !title) {
            return new Response(JSON.stringify({ error: 'Missing required fields: title and pdfFile are required' }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        }

        // Validate file type
        if (file.type !== 'application/pdf') {
            return new Response(JSON.stringify({ error: 'Only PDF files are allowed' }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            return new Response(JSON.stringify({ error: 'File size exceeds 10MB limit' }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        }

        // Generate unique filename
        const timestamp = Date.now();
        const sanitizedTitle = title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
        const filename = `song-pdfs/${timestamp}-${sanitizedTitle}.pdf`;

        // Upload to Vercel Blob
        const blob = await put(filename, file, {
            access: 'public',
            contentType: 'application/pdf',
        });

        return new Response(JSON.stringify({ 
            success: true,
            url: blob.url,
            filename: filename,
            title: title
        }), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    } catch (error: any) {
        console.error('Upload error:', error);
        
        let errorMessage = 'Failed to upload file';
        
        if (error?.message?.includes('BLOB_READ_WRITE_TOKEN')) {
            errorMessage = 'Vercel Blob token not configured. Please add BLOB_READ_WRITE_TOKEN to your environment variables.';
        } else if (error?.message) {
            errorMessage = error.message;
        }
        
        return new Response(JSON.stringify({ 
            error: errorMessage,
            details: error?.message || error?.code,
        }), {
            status: 500,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
};
