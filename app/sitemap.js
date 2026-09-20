import { isDatabaseConnected, memoryProducts } from '@/lib/db';
import Product from '@/models/Product';
import { initAPI } from '@/lib/api-middleware';

export const revalidate = 3600;

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mykidzo.com';

  const staticPages = [
    '',
    '/products',
    '/about',
    '/order-tracking',
    '/contact',
    '/faq',
    '/shipping-policy',
    '/returns-exchanges',
    '/privacy-policy',
    '/terms-of-service',
    '/refund-policy'
  ].map(route => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString(),
    changeFrequency: route === '' || route === '/products' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : (route === '/products' || route === '/about' ? 0.9 : 0.7),
  }));

  let categoryRoutes = [];
  try {
    await initAPI();
    const Category = (await import('@/models/Category')).default;
    const cats = await Category.find({}, 'name').lean();
    categoryRoutes = (cats || []).map(cat => ({
      url: `${baseUrl}/products?category=${encodeURIComponent(cat.name)}`,
      lastModified: new Date().toISOString(),
      changeFrequency: 'daily',
      priority: 0.85,
    }));
  } catch (e) {
    categoryRoutes = [];
  }

  let productRoutes = [];
  try {
    await initAPI();
    let products = [];
    if (!isDatabaseConnected) {
      products = memoryProducts || [];
    } else {
      products = await Product.find({}, '_id updatedAt').lean();
    }

    productRoutes = products.map(p => ({
      url: `${baseUrl}/product/${p._id}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt).toISOString() : new Date().toISOString(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
  } catch (e) {
    console.error('Error generating product sitemap entries:', e);
  }

  return [...staticPages, ...categoryRoutes, ...productRoutes];
}
