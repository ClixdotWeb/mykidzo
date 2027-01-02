import Product from '@/models/Product';
import User from '@/models/User';
import Category from '@/models/Category';
import Banner from '@/models/Banner';
import PopularSearch from '@/models/PopularSearch';
import Collection from '@/models/Collection';
import Size from '@/models/Size';
import ProductGroup from '@/models/ProductGroup';
import Order from '@/models/Order';
import bcrypt from 'bcryptjs';

import fs from 'fs';
import path from 'path';

import { categories as defaultCategories, products as defaultProducts } from '@/data/products';

const customProductsFilePath = path.join(process.cwd(), 'data', 'custom_products.json');

const loadCustomProducts = () => {
  try {
    if (fs.existsSync(customProductsFilePath)) {
      const data = fs.readFileSync(customProductsFilePath, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load custom products file:', e);
  }
  return [];
};

export const saveMemoryProducts = () => {
  try {
    const dir = path.dirname(customProductsFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(customProductsFilePath, JSON.stringify(memoryProducts, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save memoryProducts to file:', e);
  }
};

const customCategoriesFilePath = path.join(process.cwd(), 'data', 'custom_categories.json');

const loadCustomCategories = () => {
  try {
    if (fs.existsSync(customCategoriesFilePath)) {
      const data = fs.readFileSync(customCategoriesFilePath, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load custom categories file:', e);
  }
  return [];
};

export const saveMemoryCategories = () => {
  try {
    const dir = path.dirname(customCategoriesFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(customCategoriesFilePath, JSON.stringify(memoryCategories, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save memoryCategories to file:', e);
  }
};

const customOrdersFilePath = path.join(process.cwd(), 'data', 'custom_orders.json');

const loadCustomOrders = () => {
  try {
    if (fs.existsSync(customOrdersFilePath)) {
      const data = fs.readFileSync(customOrdersFilePath, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load custom orders file:', e);
  }
  return [];
};

export const saveMemoryOrders = () => {
  try {
    const dir = path.dirname(customOrdersFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(customOrdersFilePath, JSON.stringify(memoryOrders, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save memoryOrders to file:', e);
  }
};

const customCollectionsFilePath = path.join(process.cwd(), 'data', 'custom_collections.json');

const loadCustomCollections = () => {
  try {
    if (fs.existsSync(customCollectionsFilePath)) {
      const data = fs.readFileSync(customCollectionsFilePath, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load custom collections file:', e);
  }
  return [];
};

export const saveMemoryCollections = () => {
  try {
    const dir = path.dirname(customCollectionsFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(customCollectionsFilePath, JSON.stringify(memoryCollections, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save memoryCollections to file:', e);
  }
};

export const memoryOrders = loadCustomOrders();
export const memoryProductGroups = [];
export const memoryCollections = loadCustomCollections();
export const memorySizes = [];
export const memoryCategories = loadCustomCategories();
export const memoryProducts = loadCustomProducts();
const customBannersFilePath = path.join(process.cwd(), 'data', 'custom_banners.json');

// Static default banners removed — only DB/file banners are served

export const loadCustomBanners = () => {
  try {
    if (fs.existsSync(customBannersFilePath)) {
      const data = fs.readFileSync(customBannersFilePath, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load custom banners file:', e);
  }
  return []; // No static fallback — return empty so hero section stays hidden
};

export const saveMemoryBanners = () => {
  try {
    const dir = path.dirname(customBannersFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(customBannersFilePath, JSON.stringify(memoryBanners, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save memoryBanners to file:', e);
  }
};

export const memoryBanners = loadCustomBanners();

export const memoryReviews = [
  {
    _id: 'rev1',
    productId: '60c72b2f9b1d8a0015f8b001',
    user: 'Albin Joseph',
    email: 'albinjoseph@gmail.com',
    productName: 'Retro High-Waist Straight Jeans',
    rating: 5,
    comment: 'Extremely high quality denim. The fit is outstanding and very comfortable! Highly recommended.',
    orderId: 'ORD_944601',
    likes: 12,
    replies: [
      {
        user: 'Admin',
        text: 'Thank you Albin! Glad you loved the quality.',
        isAdmin: true,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    _id: 'rev2',
    productId: '60c72b2f9b1d8a0015f8b002',
    user: 'Maria Mathew',
    email: 'mariamathew@gmail.com',
    productName: 'Sleek Off-White Linen Trousers',
    rating: 5,
    comment: 'Beautiful drape and breathable linen fabric. Excellent tailoring and quick delivery. Will buy again!',
    orderId: 'ORD_238876',
    likes: 5,
    replies: [],
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const memoryUsers = [
  {
    _id: 'mem_admin_001',
    name: process.env.ADMIN_NAME || 'My Cart Administrator',
    email: (process.env.ADMIN_EMAIL || 'admin@mykidzo.com').trim().toLowerCase(),
    phone: (process.env.ADMIN_PHONE || '9876543210').trim(),
    password: bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Mykidzo@2026', 10),
    role: 'admin',
    avatar: 'https://ui-avatars.com/api/?name=MC&background=4caf50&color=fff&bold=true',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'mem_admin_002',
    name: 'My Cart',
    email: 'mykidzoweb@gmail.com',
    password: bcrypt.hashSync('Mykidzoweb@2007', 10),
    role: 'admin',
    avatar: 'https://ui-avatars.com/api/?name=MC&background=4caf50&color=fff&bold=true',
    createdAt: new Date().toISOString()
  }
];

const customSettingsFilePath = path.join(process.cwd(), 'data', 'custom_settings.json');

const loadCustomSettings = () => {
  try {
    if (fs.existsSync(customSettingsFilePath)) {
      const data = fs.readFileSync(customSettingsFilePath, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load custom settings file:', e);
  }
  return [
    { key: 'free_shipping_threshold', value: 600 },
    { key: 'cod_settings', value: { enabled: true, advancePercent: 30 } }
  ];
};

export const saveMemorySettings = () => {
  try {
    const dir = path.dirname(customSettingsFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(customSettingsFilePath, JSON.stringify(memorySettings, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save memorySettings to file:', e);
  }
};

export const memoryContactMessages = [];
export const memoryNewsletterSubscribers = [];
export const memoryNotifications = [];
export const memorySettings = loadCustomSettings();


import { prisma } from './prisma';

export let isDatabaseConnected = false;

let connectionPromise = null;

export const connectDB = async () => {
  if (isDatabaseConnected) {
    return prisma;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || databaseUrl.includes('your_password_here')) {
    isDatabaseConnected = false;
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = prisma.$connect()
      .then(async () => {
        isDatabaseConnected = true;
        console.log('\n🚀 PostgreSQL (Prisma) Connected Successfully!');

        // Ensure default admin exists
        if (!global.adminChecked) {
          const adminEmail = (process.env.ADMIN_EMAIL || 'admin@mykidzo.com').trim().toLowerCase();
          const adminPassword = process.env.ADMIN_PASSWORD || 'Mykidzo@2026';
          const adminName = process.env.ADMIN_NAME || 'My Cart Administrator';
          const adminPhone = (process.env.ADMIN_PHONE || '').trim();

          const adminExists = await User.findOne({ email: adminEmail });
          
          if (!adminExists) {
            await User.create({
              name: adminName,
              email: adminEmail,
              phone: adminPhone,
              password: adminPassword,
              role: 'admin',
              avatar: 'https://ui-avatars.com/api/?name=MC&background=4caf50&color=fff&bold=true'
            });
            console.log(`🛡️  Security: Default admin account created (${adminEmail})`);
          } else {
            // Ensure admin role and updated password hash
            let needsSave = false;
            if (adminExists.role !== 'admin') {
              adminExists.role = 'admin';
              needsSave = true;
            }
            if (adminPassword) {
              adminExists.password = adminPassword;
              needsSave = true;
            }
            if (needsSave) {
              await adminExists.save();
            }
          }
          global.adminChecked = true;
        }

        return prisma;
      })
      .catch((err) => {
        isDatabaseConnected = false;
        connectionPromise = null;
        console.warn('PostgreSQL connection fallback to in-memory mode:', err.message);
        return null;
      });
  }

  return connectionPromise;
};
