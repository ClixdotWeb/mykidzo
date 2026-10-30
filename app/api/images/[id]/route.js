export const dynamic = 'force-dynamic';

import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

// Widths a client may request with ?w= (requests snap up to the nearest one)
const ALLOWED_WIDTHS = [128, 256, 384, 480, 640, 800, 1080, 1280];
const MAX_MEMORY_ENTRIES = 300;

// Resized images kept in memory (the container's data dir may not be writable)
const resizedCache = new Map();
const inflight = new Map();

let sharpModule;
async function loadSharp() {
  if (sharpModule === undefined) {
    try {
      sharpModule = (await import('sharp')).default;
    } catch (e) {
      sharpModule = null;
    }
  }
  return sharpModule;
}

function snapWidth(raw) {
  const w = parseInt(raw, 10);
  if (!Number.isFinite(w) || w <= 0) return null;
  return ALLOWED_WIDTHS.find(a => a >= w) || ALLOWED_WIDTHS[ALLOWED_WIDTHS.length - 1];
}

function rememberResized(key, value) {
  if (resizedCache.size >= MAX_MEMORY_ENTRIES) {
    resizedCache.delete(resizedCache.keys().next().value);
  }
  resizedCache.set(key, value);
}

// Load the original image from local disk cache or PostgreSQL
async function loadOriginal(id, cacheDir) {
  const cachedFilePath = path.join(cacheDir, id);
  const metaPath = path.join(cacheDir, id + '.meta.json');

  if (fs.existsSync(cachedFilePath)) {
    try {
      let contentType = 'image/jpeg';
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        contentType = meta.contentType || 'image/jpeg';
      }
      return { buffer: fs.readFileSync(cachedFilePath), contentType };
    } catch (cacheReadErr) {}
  }

  try {
    const stored = await prisma.storedImage.findUnique({
      where: { id },
    });

    if (stored && stored.data) {
      return { buffer: Buffer.from(stored.data), contentType: stored.mimeType || 'image/jpeg' };
    }
  } catch (dbErr) {
    // Database might not be reachable on localhost
  }

  return null;
}

async function resize(id, width, cacheDir) {
  const key = id + '_w' + width;
  if (resizedCache.has(key)) return resizedCache.get(key);

  const diskPath = path.join(cacheDir, key + '.webp');
  if (fs.existsSync(diskPath)) {
    try {
      const buffer = fs.readFileSync(diskPath);
      rememberResized(key, buffer);
      return buffer;
    } catch (e) {}
  }

  if (inflight.has(key)) return inflight.get(key);

  const job = (async () => {
    const sharp = await loadSharp();
    if (!sharp) return null;
    const original = await loadOriginal(id, cacheDir);
    if (!original || original.contentType.includes('svg') || original.contentType.includes('gif')) return null;

    const buffer = await sharp(original.buffer)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();

    rememberResized(key, buffer);
    try {
      if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(diskPath, buffer);
    } catch (e) {}
    return buffer;
  })();

  inflight.set(key, job);
  try {
    return await job;
  } finally {
    inflight.delete(key);
  }
}

// GET /api/images/[id] - Serve image binary from local disk cache or PostgreSQL.
// Optional ?w=<px> returns a resized WebP copy; on any failure the original is served.
export async function GET(req, { params }) {
  try {
    const { id } = await params;

    if (!id) {
      return new Response('Image ID required', { status: 400 });
    }

    const cacheDir = path.join(process.cwd(), 'data', 'image_cache');
    const width = /^[a-z0-9]+$/i.test(id) ? snapWidth(new URL(req.url).searchParams.get('w')) : null;

    if (width) {
      try {
        const resized = await resize(id, width, cacheDir);
        if (resized) {
          return new Response(resized, {
            status: 200,
            headers: {
              'Content-Type': 'image/webp',
              'Content-Length': resized.length.toString(),
              'Cache-Control': 'public, max-age=31536000, immutable',
              'ETag': '"' + id + '-w' + width + '"',
            },
          });
        }
      } catch (resizeErr) {
        console.warn('Image resize failed, serving original:', resizeErr.message);
      }
    }

    const original = await loadOriginal(id, cacheDir);
    if (original) {
      return new Response(original.buffer, {
        status: 200,
        headers: {
          'Content-Type': original.contentType,
          'Content-Length': original.buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'ETag': '"' + id + '"',
        },
      });
    }

    return new Response('Image not found', { status: 404 });
  } catch (error) {
    console.error('Image serve error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
