import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

// ── Embedded seed data for Kids & Toys Brand ─────────────────────────

let PRODUCTS = [];
try {
  const prodPath = path.join(process.cwd(), 'data', 'custom_products.json');
  if (fs.existsSync(prodPath)) {
    const parsed = JSON.parse(fs.readFileSync(prodPath, 'utf8'));
    if (Array.isArray(parsed) && parsed.length > 0) {
      PRODUCTS = parsed;
    }
  }
} catch (e) {}

if (PRODUCTS.length === 0) {
  PRODUCTS = [
    {
      id: 'prod_mykidzo_magnetic_tiles_100',
      name: 'MYKIDZO 100-Piece 3D Magnetic Building Tiles Set',
      code: 'MK-MAG-100',
      price: 1499,
      mrp: 2499,
      category: 'Building Blocks & Tiles',
      subcategory: 'Magnetic Tiles',
      image: '/assets/products/magnetic_tiles_main.jpg',
      subImages: [],
      description: 'Ignite your child\'s creativity and spatial intelligence with MYKIDZO 100-Piece 3D Magnetic Building Tiles. Featuring reinforced ultrasonic welding, extra-strong neodymium magnets, and rainbow jewel transparency.',
      specifications: [
        { key: 'Brand', value: 'MYKIDZO' },
        { key: 'Recommended Age', value: '3+ Years' },
        { key: 'Material', value: 'BPA-Free Non-Toxic Food-Grade ABS Plastic' }
      ],
      highlights: [
        { title: 'Inspires STEM Learning', description: 'Develops early engineering and geometry.' }
      ],
      featured: true,
      gender: 'learn_stem',
      colors: [],
      textures: [],
      variants: [],
      inventory: [{ variant: '', color: '', stock: 180 }],
      views: 320
    }
  ];
}

let CATEGORIES = [];
try {
  const catPath = path.join(process.cwd(), 'data', 'custom_categories.json');
  if (fs.existsSync(catPath)) {
    const parsed = JSON.parse(fs.readFileSync(catPath, 'utf8'));
    if (Array.isArray(parsed) && parsed.length > 0) {
      CATEGORIES = parsed;
    }
  }
} catch (e) {}

if (CATEGORIES.length === 0) {
  CATEGORIES = [
    { name: 'STEM & Educational Toys', image: '', subcategories: ['Science Kits', 'Robotics', 'Math & Counting'] },
    { name: 'Building Blocks & Tiles', image: '', subcategories: ['Magnetic Tiles', 'Construction Bricks'] },
    { name: 'RC Vehicles & Action Toys', image: '', subcategories: ['RC Cars & Trucks', 'Action Figures'] },
    { name: 'Board Games & Puzzles', image: '', subcategories: ['Jigsaw Puzzles', 'Family Games'] },
    { name: 'Plush & Soft Toys', image: '', subcategories: ['Teddy Bears', 'Stuffed Animals'] },
    { name: 'Baby & Toddler (0-3 Yrs)', image: '', subcategories: ['Activity Cubes', 'Musical Toys'] },
    { name: 'Arts, Crafts & DIY', image: '', subcategories: ['Drawing Tablets', 'DIY Kits'] }
  ];
}

let COLLECTIONS = [];
try {
  const colPath = path.join(process.cwd(), 'data', 'custom_collections.json');
  if (fs.existsSync(colPath)) {
    const parsed = JSON.parse(fs.readFileSync(colPath, 'utf8'));
    if (Array.isArray(parsed) && parsed.length > 0) {
      COLLECTIONS = parsed;
    }
  }
} catch (e) {}

if (COLLECTIONS.length === 0) {
  COLLECTIONS = [
    { name: 'all', image: '' },
    { name: 'mykidzo', image: '' },
    { name: 'learn_stem', image: '' },
    { name: 'baby_toddler', image: '' },
    { name: 'trending collection', image: '' }
  ];
}

const ADMINS = [
  { 
    email: (process.env.ADMIN_EMAIL || 'admin@mykidzo.com').trim().toLowerCase(), 
    name: process.env.ADMIN_NAME || 'Mykidzo Administrator', 
    password: process.env.ADMIN_PASSWORD || 'admin@123', 
    role: 'admin' 
  },
  { email: 'mykidzoweb@gmail.com', name: 'Mykidzo', password: 'Mykidzoweb@2007', role: 'admin' }
];

let BANNERS = [];
try {
  const possiblePaths = [
    path.join(process.cwd(), 'data', 'custom_banners.json'),
    path.join(__dirname, '..', 'data', 'custom_banners.json')
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        BANNERS = parsed.map(b => ({
          id: b.id || b._id || `banner_${Date.now()}`,
          image: b.image || '',
          mobileImage: b.mobileImage || '',
          title: b.title || 'Mykidzo Banner',
          subtitle: b.subtitle || '',
          description: b.description || '',
          link: b.link || '/products',
          buttonText: b.buttonText || 'Shop Now'
        }));
        break;
      }
    }
  }
} catch (e) {
  console.warn('Could not read custom_banners.json for seeding:', e.message);
}

if (BANNERS.length === 0) {
  BANNERS = [
    {
      id: 'banner_1',
      image: '/mykidzo_banner.png',
      mobileImage: '/mykidzo_clean_banner.png',
      title: 'Big Joy Sale! Up to 40% Off',
      subtitle: 'Spark Curiosity & Fun Every Day',
      description: 'Explore 3D Magnetic Building Tiles, Science Kits & Creative STEM Toys. 100% Non-Toxic & Child-Safe.',
      link: '/products',
      buttonText: 'Shop Toys Now'
    },
    {
      id: 'banner_2',
      image: '/mykidzo_banner.png',
      mobileImage: '/mykidzo_clean_banner.png',
      title: '100% Child-Safe & BIS Certified',
      subtitle: 'Parent-Approved Quality Guaranteed',
      description: 'Crafted with smooth rounded edges, BPA-free materials, and certified safe for hours of joyful discovery.',
      link: '/products',
      buttonText: 'Explore Collection'
    },
    {
      id: 'banner_3',
      image: '/mykidzo_banner.png',
      mobileImage: '/mykidzo_clean_banner.png',
      title: 'Unleash Big Adventures!',
      subtitle: 'High-Speed RC Cars & Action Toys',
      description: 'All-terrain monster trucks, rechargeable stunt vehicles, and interactive play sets for little thrill-seekers.',
      link: '/products',
      buttonText: 'Order Today'
    }
  ];
}

// ── Main Seeder ───────────────────────────────────────────────────────────────

async function seed() {
  console.log('🌱 Starting PostgreSQL Seeding...\n');

  // 1. Collections
  console.log('1️⃣ Seeding Collections...');
  for (const col of COLLECTIONS) {
    await prisma.collection.upsert({
      where: { name: col.name },
      update: {}, // Preserve existing collection data modified by admin
      create: { name: col.name, image: col.image }
    }).catch(e => console.warn(`  Collection ${col.name}:`, e.message));
  }

  // 2. Categories
  console.log('2️⃣ Seeding Categories...');
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {}, // Preserve existing category data modified by admin
      create: { name: cat.name, image: cat.image, subcategories: cat.subcategories }
    }).catch(e => console.warn(`  Category ${cat.name}:`, e.message));
  }
  console.log(`  ✅ Checked ${CATEGORIES.length} categories.`);

  // 3. Products
  console.log('3️⃣ Seeding Products...');
  let productCount = 0;
  for (const prod of PRODUCTS) {
    const { id, ...data } = prod;
    await prisma.product.upsert({
      where: { id },
      update: {}, // Preserve existing products modified in admin panel
      create: { id, ...data }
    }).then(() => productCount++).catch(e => console.warn(`  Product ${prod.name}:`, e.message));
  }
  console.log(`  ✅ Checked ${productCount} products.`);

  // 4. Admin Accounts
  console.log('4️⃣ Seeding Admin Accounts...');
  for (const adm of ADMINS) {
    const hashedPassword = await bcrypt.hash(adm.password, 10);
    await prisma.user.upsert({
      where: { email: adm.email },
      update: { role: adm.role },
      create: { name: adm.name, email: adm.email, password: hashedPassword, role: adm.role, avatar: '' }
    }).catch(e => console.warn(`  Admin ${adm.email}:`, e.message));
  }
  console.log(`  ✅ Checked ${ADMINS.length} admin accounts.`);

  // 5. Banners (Sync banners from custom_banners.json into PostgreSQL)
  console.log('5️⃣ Checking Banners...');
  const existingBanners = await prisma.banner.findMany().catch(() => []);
  
  // Clean out legacy fashion/dummy banners or mismatched count
  const needsReset = existingBanners.length !== BANNERS.length ||
    existingBanners.some(b => 
      !b.mobileImage || 
      b.mobileImage === b.image || 
      b.image.includes('posters__') || 
      b.image.includes('/assets/b') ||
      b.image.includes('/assets/B')
    );

  if (existingBanners.length === 0 || needsReset) {
    await prisma.banner.deleteMany({});
    console.log('  🔄 Cleared outdated banners from database.');
    for (const banner of BANNERS) {
      await prisma.banner.create({
        data: banner
      }).catch(e => console.warn(`  Banner ${banner.id}:`, e.message));
    }
    console.log(`  ✅ Seeded ${BANNERS.length} real dynamic banners.`);
  } else {
    // Upsert any changes from custom_banners.json
    for (const banner of BANNERS) {
      const bannerId = banner.id || banner._id;
      await prisma.banner.upsert({
        where: { id: bannerId },
        update: {
          image: banner.image,
          mobileImage: banner.mobileImage,
          title: banner.title,
          subtitle: banner.subtitle || '',
          description: banner.description || '',
          link: banner.link || '/products',
          buttonText: banner.buttonText || 'Shop Now'
        },
        create: {
          id: bannerId,
          image: banner.image,
          mobileImage: banner.mobileImage,
          title: banner.title,
          subtitle: banner.subtitle || '',
          description: banner.description || '',
          link: banner.link || '/products',
          buttonText: banner.buttonText || 'Shop Now'
        }
      }).catch(e => console.warn(`  Banner ${bannerId}:`, e.message));
    }
    console.log(`  ✅ Synced banners with database.`);
  }

  // 6. Default Settings
  console.log('6️⃣ Checking Default Settings...');
  const settings = [
    { key: 'free_shipping_threshold', value: 600 },
    { key: 'company_name', value: 'Mykidzo' },
    {
      key: 'invoice_settings',
      value: {
        companyName: 'Mykidzo',
        companyEmail: 'support@mykidzo.com',
        companyPhone: '+91 9876543210',
        companyStreet: 'Kozhikode, Kerala',
        companyCity: 'Kozhikode',
        companyState: 'Kerala',
        companyPin: '673001'
      }
    }
  ];
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {}, // Preserve settings customized in admin dashboard
      create: { key: s.key, value: s.value }
    }).catch(() => {});
  }

  console.log('\n🎉 Database Verification & Seeding Complete!');
}

seed()
  .catch(e => { console.error('Seeding error:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
