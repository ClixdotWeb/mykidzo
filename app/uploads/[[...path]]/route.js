import path from 'path';
import fs from 'fs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon'
};

export async function GET(req, { params }) {
  try {
    const segments = (await params).path || [];
    if (!segments || segments.length === 0) {
      return new NextResponse('File path missing', { status: 400 });
    }

    // Sanitize path segments to prevent directory traversal
    const safeSegments = segments.map(s => path.basename(s));
    
    // Check in public/uploads first
    let filePath = path.join(process.cwd(), 'public', 'uploads', ...safeSegments);
    
    if (!fs.existsSync(filePath)) {
      // Check in public root as fallback
      filePath = path.join(process.cwd(), 'public', ...safeSegments);
    }

    if (!fs.existsSync(filePath)) {
      return new NextResponse('Image not found', { status: 404 });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const fileBuffer = fs.readFileSync(filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'Content-Length': fileBuffer.length.toString()
      }
    });
  } catch (err) {
    console.error('Error serving upload file:', err);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
