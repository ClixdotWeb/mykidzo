/**
 * Normalizes and sanitizes any image URL or file path.
 * - Strips localhost origins (e.g. http://localhost:3000/api/images/... -> /api/images/...)
 * - Preserves HTTPS / data URLs as-is
 * - Resolves local paths (/api/images/..., /uploads/..., or bare filename)
 */
export function getSafeImageUrl(img) {
  if (!img) return '';
  if (typeof img === 'object') {
    img = img.url || img.src || img.path || '';
  }
  if (!img || typeof img !== 'string') return '';

  let clean = img.trim();

  // Strip localhost / 127.0.0.1 origins
  if (clean.includes('localhost:') || clean.includes('127.0.0.1:')) {
    try {
      const u = new URL(clean);
      clean = u.pathname + u.search;
    } catch {
      const slashIdx = clean.indexOf('/', clean.indexOf('://') + 3);
      if (slashIdx !== -1) clean = clean.slice(slashIdx);
    }
  }

  // Absolute external URLs (e.g. old cloudinary or unsplash references)
  if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:')) {
    return clean;
  }

  // Leading slash paths (e.g. /api/images/[id], /uploads/...)
  if (clean.startsWith('/')) {
    return clean;
  }

  // uploads/ relative path
  if (clean.startsWith('uploads/')) {
    return `/${clean}`;
  }

  // Bare upload filename (e.g. file-12345.jpg, image-12345.png)
  return `/uploads/${clean}`;
}

/**
 * Returns a safe image URL.
 * Images are served from PostgreSQL via /api/images/[id] — no external transformations needed.
 *
 * @param {string} url - The original image URL or path
 * @param {number} [width] - Unused (kept for API compatibility)
 * @returns {string} - The safe URL
 */
export function getOptimizedImageUrl(url, width) {
  return getSafeImageUrl(url);
}