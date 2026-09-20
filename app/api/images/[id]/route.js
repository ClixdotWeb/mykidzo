export const dynamic = 'force-dynamic';

import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

// GET /api/images/[id] - Serve image binary from local disk cache, PostgreSQL, or live fallback
export async function GET(req, { params }) {
  try {
    const { id } = await params;

    if (!id) {
      return new Response('Image ID required', { status: 400 });
    }

    // 1. Check local disk cache (instant 0ms response)
    const cacheDir = path.join(process.cwd(), 'data', 'image_cache');
    const cachedFilePath = path.join(cacheDir, id);
    const metaPath = path.join(cacheDir, id + '.meta.json');

    if (fs.existsSync(cachedFilePath)) {
      try {
        let contentType = 'image/jpeg';
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          contentType = meta.contentType || 'image/jpeg';
        }
        const fileBuffer = fs.readFileSync(cachedFilePath);
        return new Response(fileBuffer, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Content-Length': fileBuffer.length.toString(),
            'Cache-Control': 'public, max-age=31536000, immutable',
            'ETag': '"' + id + '"',
          },
        });
      } catch (cacheReadErr) {}
    }

    // 2. Query Prisma if connected
    try {
      const stored = await prisma.storedImage.findUnique({
        where: { id },
      });

      if (stored && stored.data) {
        return new Response(stored.data, {
          status: 200,
          headers: {
            'Content-Type': stored.mimeType || 'image/jpeg',
            'Content-Length': stored.size ? stored.size.toString() : stored.data.length.toString(),
            'Cache-Control': 'public, max-age=31536000, immutable',
            'ETag': '"' + id + '"',
          },
        });
      }
    } catch (dbErr) {
      // Database might not be reachable on localhost, continue to proxy fallback
    }

    return new Response('Image not found', { status: 404 });
  } catch (error) {
    console.error('Image serve error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}