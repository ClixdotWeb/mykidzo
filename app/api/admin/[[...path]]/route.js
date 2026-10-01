import { initAPI, getAuthenticatedUser, errorResponse, jsonResponse } from '@/lib/api-middleware';
import User from '@/models/User';
import Product from '@/models/Product';
import ContactMessage from '@/models/ContactMessage';
import Newsletter from '@/models/Newsletter';
import Category from '@/models/Category';
import Banner from '@/models/Banner';
import ProductGroup from '@/models/ProductGroup';
import Setting from '@/models/Setting';
import Order from '@/models/Order';
import PopularSearch from '@/models/PopularSearch';
import Size from '@/models/Size';
import { isDatabaseConnected, memoryUsers, memoryProducts, memoryContactMessages, memoryNewsletterSubscribers, memoryBanners, memoryProductGroups, memorySettings, memoryOrders, memorySizes, saveMemoryBanners, saveMemorySettings } from '@/lib/db';
import { uploadToCloudinaryOrLocal, deleteFromCloudinary } from '@/lib/cloudinary';
import { NextResponse } from 'next/server';

// GET /api/admin/stats, /api/admin/users, /api/admin/contact-messages, /api/admin/newsletter-subscribers
export async function GET(req, { params }) {
  await initAPI();
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') return errorResponse('Not authorized as an admin', 401);

  const path = (await params).path || [];
  const action = path[0];

  // GET /api/admin/dashboard-init
  if (action === 'dashboard-init') {
    try {
      if (!isDatabaseConnected) {
        const groupMap = {};
        memoryProducts.forEach(p => {
          const cat = p.category || 'accessories';
          groupMap[cat] = (groupMap[cat] || 0) + 1;
        });
        const categoryBreakdown = Object.keys(groupMap).map(name => ({
          name,
          count: groupMap[name]
        }));
        const stats = {
          totalUsers: memoryUsers.length,
          totalProducts: memoryProducts.length,
          totalCategories: memoryCategories.length,
          categoryBreakdown,
          recentUsers: [...memoryUsers].reverse().slice(0, 5)
        };

        const populatedGroups = memoryProductGroups.map(g => {
          const prods = g.products.map(pId => memoryProducts.find(p => p._id === pId)).filter(Boolean);
          return { ...g, products: prods };
        });

        return jsonResponse({
          stats,
          users: [...memoryUsers].reverse(),
          categories: [...memoryCategories].reverse(),
          productGroups: populatedGroups,
          orders: [...memoryOrders].filter(o => {
            if (!o || o.status === 'Pending Payment') return false;
            const isCOD = o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'COD' || o.isPartialCod || /cod|cash/i.test(o.paymentMethod || '');
            const isPaid = o.paymentStatus === 'Paid' || o.paymentStatus === 'Partially Paid';
            return isPaid || isCOD;
          }).reverse(),
          banners: memoryBanners,
          popularSearches: [],
          sizes: memorySizes,
          products: [...memoryProducts].reverse()
        });
      }

      // Fetch all database records concurrently in a single thread to save network RTT
      const [
        totalUsers,
        totalProducts,
        categoriesGroup,
        recentUsers,
        users,
        categories,
        productGroups,
        orders,
        banners,
        popularSearches,
        sizes,
        productsList
      ] = await Promise.all([
        User.countDocuments(),
        Product.countDocuments(),
        Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
        User.find({}).sort({ createdAt: -1 }).limit(5),
        User.find({}).sort({ createdAt: -1 }),
        Category.find({}).sort({ createdAt: -1 }),
        ProductGroup.find({}).populate('products'),
        Order.find({}).sort({ createdAt: -1 }),
        Banner.find({}).sort({ id: 1 }),
        PopularSearch.find({}).sort({ createdAt: -1 }),
        Size.find({}).sort({ createdAt: -1 }),
        Product.find({}).sort({ createdAt: -1 })
      ]);

      const totalCategories = categoriesGroup.length;
      const stats = {
        totalUsers,
        totalProducts,
        totalCategories,
        categoryBreakdown: categoriesGroup.map(g => ({ name: g._id, count: g.count })),
        recentUsers
      };

      // Clean up the specific Mykidzo Administrator test order (#568352) if present
      let cleanOrdersList = orders;
      try {
        const testOrder = (orders || []).find(o => {
          const userName = (o.user || '').toLowerCase();
          const isRasheed = userName.includes('rasheed') || userName.includes('muhammedkutty');
          if (isRasheed) return false;
          return (o._id && String(o._id).includes('568352')) ||
            (o.email === 'admin@mykidzo.com' && userName.includes('administrator'));
        });
        if (testOrder) {
          if (isDatabaseConnected) {
            await Order.findByIdAndDelete(testOrder.id || testOrder._id).catch(() => {});
          } else {
            const idx = memoryOrders.findIndex(m => m._id === testOrder._id);
            if (idx !== -1) {
              memoryOrders.splice(idx, 1);
              saveMemoryOrders();
            }
          }
          cleanOrdersList = (orders || []).filter(o => o._id !== testOrder._id);
        }
      } catch (purgeErr) {
        console.warn('Error purging admin test order:', purgeErr);
      }

      const normalizedOrdersList = (cleanOrdersList || []).map(o => {
        const doc = typeof o.toObject === 'function' ? o.toObject() : { ...o };
        if (doc.isPartialCod || doc.paymentMethod === 'Cash on Delivery') {
          const tot = Number(doc.total) || 0;
          const adv = (doc.advanceAmount && doc.advanceAmount < tot) ? doc.advanceAmount : Math.round(tot * 0.3);
          doc.advanceAmount = adv;
          doc.remainingAmount = Math.max(0, tot - adv);
          doc.isPartialCod = true;
          doc.codPercent = 30;
        }
        return doc;
      });

      return jsonResponse({
        stats,
        users,
        categories,
        productGroups,
        orders: normalizedOrdersList,
        banners,
        popularSearches,
        sizes,
        products: productsList
      });

    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // GET /api/admin/stats
  if (action === 'stats') {
    try {
      if (!isDatabaseConnected) {
        const totalUsers = memoryUsers.length;
        const totalProducts = memoryProducts.length;

        const groupMap = {};
        memoryProducts.forEach(p => {
          const cat = p.category || 'accessories';
          groupMap[cat] = (groupMap[cat] || 0) + 1;
        });

        const categoryBreakdown = Object.keys(groupMap).map(name => ({
          name,
          count: groupMap[name]
        }));

        const totalCategories = categoryBreakdown.length;
        const recentUsers = [...memoryUsers].reverse().slice(0, 5);

        return jsonResponse({
          totalUsers,
          totalProducts,
          totalCategories,
          categoryBreakdown,
          recentUsers
        });
      }

      const totalUsers = await User.countDocuments();
      const totalProducts = await Product.countDocuments();

      const categoriesGroup = await Product.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]);
      const totalCategories = categoriesGroup.length;
      const recentUsers = await User.find({}).sort({ createdAt: -1 }).limit(5);

      return jsonResponse({
        totalUsers,
        totalProducts,
        totalCategories,
        categoryBreakdown: categoriesGroup.map(g => ({ name: g._id, count: g.count })),
        recentUsers
      });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // GET /api/admin/users
  if (action === 'users') {
    try {
      if (!isDatabaseConnected) {
        return jsonResponse([...memoryUsers].reverse());
      }
      const users = await User.find({}).sort({ createdAt: -1 });
      return jsonResponse(users);
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // GET /api/admin/contact-messages
  if (action === 'contact-messages') {
    try {
      if (!isDatabaseConnected) {
        return jsonResponse([...memoryContactMessages].reverse());
      }
      const messages = await ContactMessage.find({}).sort({ createdAt: -1 });
      return jsonResponse(messages);
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // GET /api/admin/newsletter-subscribers
  if (action === 'newsletter-subscribers') {
    try {
      if (!isDatabaseConnected) {
        return jsonResponse([...memoryNewsletterSubscribers].reverse());
      }
      const subscribers = await Newsletter.find({}).sort({ createdAt: -1 });
      return jsonResponse(subscribers);
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // GET /api/admin/groups
  if (action === 'groups') {
    try {
      if (!isDatabaseConnected) {
        const populated = memoryProductGroups.map(g => {
          const prods = g.products.map(pId => memoryProducts.find(p => p._id === pId)).filter(Boolean);
          return { ...g, products: prods };
        });
        return jsonResponse(populated);
      }
      const groups = await ProductGroup.find({}).populate('products');
      return jsonResponse(groups);
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // GET /api/admin/settings
  if (action === 'settings') {
    try {
      if (!isDatabaseConnected) {
        const result = {};
        memorySettings.forEach(s => { result[s.key] = s.value; });
        return jsonResponse(result);
      }
      const settings = await Setting.find({});
      const result = {};
      settings.forEach(s => { result[s.key] = s.value; });
      return jsonResponse(result);
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}

// POST /api/admin/upload-logo
export async function POST(req, { params }) {
  await initAPI();
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') return errorResponse('Not authorized as an admin', 401);

  const path = (await params).path || [];
  const action = path[0];

  if (action === 'upload-logo') {
    try {
      const formData = await req.formData();
      const imageFile = formData.get('image');
      if (!imageFile) return errorResponse('No image uploaded', 400);

      const arrayBuffer = await imageFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const imageUrl = await uploadToCloudinaryOrLocal(buffer, imageFile.name, 'seepo/settings');
      return jsonResponse({ imageUrl }, 200, { imageUrl, message: 'Logo uploaded successfully' });
    } catch (error) {
      console.error('Upload Logo Error:', error);
      return errorResponse('Image upload failed', 500);
    }
  }

  if (action === 'upload-image') {
    try {
      const formData = await req.formData();
      const imageFile = formData.get('image');
      if (!imageFile) return errorResponse('No image uploaded', 400);

      const arrayBuffer = await imageFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const imageUrl = await uploadToCloudinaryOrLocal(buffer, imageFile.name, 'seepo/products');
      return jsonResponse({ imageUrl }, 200, { imageUrl, message: 'Image uploaded successfully' });
    } catch (error) {
      console.error('Upload Image Error:', error);
      return errorResponse('Image upload failed', 500);
    }
  }

  // POST /api/admin/groups
  if (action === 'groups') {
    try {
      const { name, products } = await req.json();
      if (!name) return errorResponse('Group name is required', 400);
      if (!products || !Array.isArray(products)) return errorResponse('Products list is required', 400);

      if (!isDatabaseConnected) {
        const newGroup = {
          _id: 'mem_group_' + Date.now(),
          name,
          products,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        memoryProductGroups.push(newGroup);
        const prods = products.map(pId => memoryProducts.find(p => p._id === pId)).filter(Boolean);
        return jsonResponse({ ...newGroup, products: prods }, 201, { message: 'Product Group created in memory cache' });
      }

      const exists = await ProductGroup.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
      if (exists) {
        return errorResponse('A product group with this name already exists', 400);
      }

      const newGroup = await ProductGroup.create({ name: name.trim(), products });
      const populated = await ProductGroup.findById(newGroup._id).populate('products');
      return jsonResponse(populated, 201, { message: 'Product Group created successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}

// PUT /api/admin/users/:id/role, /api/admin/contact-messages/:id/status, /api/admin/banners
export async function PUT(req, { params }) {
  await initAPI();
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') return errorResponse('Not authorized as an admin', 401);

  const path = (await params).path || [];
  const action = path[0];

  // PUT /api/admin/settings
  if (action === 'settings') {
    try {
      const body = await req.json();
      if (!body || typeof body !== 'object') return errorResponse('Invalid settings body', 400);

      if (!isDatabaseConnected) {
        // Update memory settings
        for (const [key, value] of Object.entries(body)) {
          const existing = memorySettings.find(s => s.key === key);
          if (existing) {
            if (key === 'invoice_settings' && existing.value && value) {
              existing.value = {
                ...existing.value,
                ...value,
                nextInvoiceNum: Math.max(Number(existing.value.nextInvoiceNum) || 1, Number(value.nextInvoiceNum) || 1)
              };
            } else {
              existing.value = value;
            }
          } else {
            memorySettings.push({ key, value });
          }
        }
        saveMemorySettings();
        const result = {};
        memorySettings.forEach(s => { result[s.key] = s.value; });
        return jsonResponse(result, 200, { message: 'Settings saved to memory cache and local storage' });
      }

      // Upsert each key-value pair into MongoDB
      for (const [key, value] of Object.entries(body)) {
        let finalValue = value;
        if (key === 'invoice_settings') {
          const existingSetting = await Setting.findOne({ key });
          if (existingSetting && existingSetting.value && value) {
            finalValue = {
              ...existingSetting.value,
              ...value,
              // Always preserve the highest nextInvoiceNum to prevent duplicate serials
              nextInvoiceNum: Math.max(Number(existingSetting.value.nextInvoiceNum) || 1, Number(value.nextInvoiceNum) || 1)
            };
          }
        }
        await Setting.findOneAndUpdate(
          { key },
          { key, value: finalValue },
          { upsert: true, new: true }
        );
      }
      const settings = await Setting.find({});
      const result = {};
      settings.forEach(s => { result[s.key] = s.value; });
      return jsonResponse(result, 200, { message: 'Settings saved to database successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // PUT /api/admin/banners
  if (action === 'banners') {
    try {
      const { banners } = await req.json();
      if (!banners || !Array.isArray(banners)) {
        return errorResponse('Invalid banners array format', 400);
      }

      const validBanners = banners.slice(0, 6);

      if (!isDatabaseConnected) {
        memoryBanners.length = 0;
        validBanners.forEach(b => {
          memoryBanners.push({
            _id: b._id || b.id || `banner_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            id: b.id || b._id,
            image: b.image || '',
            mobileImage: b.mobileImage || '',
            title: b.title || 'Mykidzo Banner',
            subtitle: b.subtitle || '',
            description: b.description || '',
            link: b.link || '/products',
            buttonText: b.buttonText || 'Shop Now'
          });
        });
        saveMemoryBanners();
        return jsonResponse(memoryBanners, 200, { message: 'Banners updated and saved to disk file successfully' });
      }

      const validIds = validBanners.map(b => b.id || b._id).filter(Boolean);
      if (validIds.length > 0) {
        await Banner.deleteMany({ id: { $nin: validIds } });
      }

      for (const b of validBanners) {
        const bannerId = b.id || b._id || `banner_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        await Banner.findOneAndUpdate(
          { id: bannerId },
          {
            id: bannerId,
            image: b.image || '',
            mobileImage: b.mobileImage || '',
            title: b.title || 'Mykidzo Banner',
            subtitle: b.subtitle || '',
            description: b.description || '',
            link: b.link || '/products',
            buttonText: b.buttonText || 'Shop Now'
          },
          { upsert: true, new: true }
        );
      }

      const updatedBanners = await Banner.find({}).sort({ createdAt: 1 });
      memoryBanners.length = 0;
      validBanners.forEach(b => memoryBanners.push(b));
      saveMemoryBanners();
      return jsonResponse(updatedBanners, 200, { message: 'Hero sliders updated successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // PUT /api/admin/users/:id/role
  if (action === 'users') {
    const id = path[1];
    const subAction = path[2];
    if (subAction === 'role') {
      try {
        if (!isDatabaseConnected) {
          const u = memoryUsers.find(x => x._id === id);
          if (!u) return errorResponse('User not found', 404);
          if (u._id === user._id) return errorResponse('You cannot change your own administrator role', 400);

          u.role = u.role === 'admin' ? 'user' : 'admin';
          return jsonResponse(u, 200, { message: `User role updated to ${u.role} successfully` });
        }

        const u = await User.findById(id);
        if (!u) return errorResponse('User not found', 404);
        if (u._id.toString() === user._id.toString()) return errorResponse('You cannot change your own administrator role', 400);

        u.role = u.role === 'admin' ? 'user' : 'admin';
        await u.save();

        return jsonResponse(u, 200, { message: `User role updated to ${u.role} successfully` });
      } catch (err) {
        return errorResponse(err.message, 500);
      }
    }
  }

  // PUT /api/admin/contact-messages/:id/status
  if (action === 'contact-messages') {
    const id = path[1];
    const subAction = path[2];
    if (subAction === 'status') {
      try {
        const { status, notes } = await req.json();

        if (!isDatabaseConnected) {
          const message = memoryContactMessages.find(m => m._id === id);
          if (!message) return errorResponse('Message not found', 404);

          if (status) message.status = status;
          if (notes !== undefined) message.notes = notes;
          message.updatedAt = new Date().toISOString();

          return jsonResponse(message, 200, { message: 'Message status updated successfully' });
        }

        const message = await ContactMessage.findById(id);
        if (!message) return errorResponse('Message not found', 404);

        if (status) message.status = status;
        if (notes !== undefined) message.notes = notes;
        await message.save();

        return jsonResponse(message, 200, { message: 'Message status updated successfully' });
      } catch (err) {
        return errorResponse(err.message, 500);
      }
    }
  }

  // PUT /api/admin/groups/:id
  if (action === 'groups') {
    const id = path[1];
    if (!id) return errorResponse('Group ID is required', 400);
    try {
      const { name, products } = await req.json();
      if (!isDatabaseConnected) {
        const index = memoryProductGroups.findIndex(g => g._id === id);
        if (index === -1) return errorResponse('Product Group not found', 404);
        
        if (name) memoryProductGroups[index].name = name.trim();
        if (products) memoryProductGroups[index].products = products;
        memoryProductGroups[index].updatedAt = new Date().toISOString();

        const prods = memoryProductGroups[index].products.map(pId => memoryProducts.find(p => p._id === pId)).filter(Boolean);
        return jsonResponse({ ...memoryProductGroups[index], products: prods }, 200, { message: 'Product Group updated in memory cache' });
      }

      const updated = await ProductGroup.findByIdAndUpdate(
        id,
        { name: name ? name.trim() : undefined, products },
        { new: true }
      ).populate('products');
      if (!updated) return errorResponse('Product Group not found', 404);
      return jsonResponse(updated, 200, { message: 'Product Group updated successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // PUT /api/admin/settings
  if (action === 'settings') {
    try {
      const { key, value } = await req.json();
      if (!key) return errorResponse('Setting key is required', 400);

      const Setting = (await import('@/models/Setting')).default;

      if (!isDatabaseConnected) {
        const idx = memorySettings.findIndex(s => s.key === key);
        if (idx >= 0) {
          memorySettings[idx].value = value;
        } else {
          memorySettings.push({ key, value });
        }
        const { saveMemorySettings } = await import('@/lib/db');
        saveMemorySettings();
        return jsonResponse({ key, value }, 200, { message: 'Setting updated in memory' });
      }

      await Setting.findOneAndUpdate(
        { key },
        { key, value },
        { upsert: true, new: true }
      );
      return jsonResponse({ key, value }, 200, { message: 'Setting saved successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}

// DELETE /api/admin/users/:id, /api/admin/contact-messages/:id, /api/admin/newsletter-subscribers/:id, /api/admin/wipe-inventory
export async function DELETE(req, { params }) {
  await initAPI();
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') return errorResponse('Not authorized as an admin', 401);

  const path = (await params).path || [];
  const action = path[0];

  // DELETE /api/admin/wipe-inventory
  if (action === 'wipe-inventory') {
    try {
      if (!isDatabaseConnected) {
        memoryProducts.length = 0;
        return jsonResponse(null, 200, { message: 'Memory-cache inventory wiped successfully' });
      }
      // Fetch all products and delete their images from storage
      const products = await Product.find({});
      for (const p of products) {
        if (p.image) {
          await deleteFromCloudinary(p.image).catch(err => console.warn("Delete main image failed:", err));
        }
        if (p.subImages && Array.isArray(p.subImages)) {
          for (const subUrl of p.subImages) {
            if (subUrl) {
              await deleteFromCloudinary(subUrl).catch(err => console.warn("Delete subImage failed:", err));
            }
          }
        }
      }

      // Fetch all categories and delete their images from storage
      const categories = await Category.find({});
      for (const c of categories) {
        if (c.image) {
          await deleteFromCloudinary(c.image).catch(err => console.warn("Delete category image failed:", err));
        }
      }

      await Product.deleteMany({});
      await Category.deleteMany({});
      return jsonResponse(null, 200, { message: 'Database inventory (all products & categories) wiped successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // DELETE /api/admin/users/:id
  if (action === 'users') {
    const id = path[1];
    try {
      if (!isDatabaseConnected) {
        const index = memoryUsers.findIndex(u => u._id === id);
        if (index === -1) return errorResponse('User not found', 404);
        if (memoryUsers[index]._id === user._id) return errorResponse('You cannot delete your own administrator account', 400);

        memoryUsers.splice(index, 1);
        return jsonResponse(null, 200, { message: 'User account deleted successfully' });
      }

      const u = await User.findById(id);
      if (!u) return errorResponse('User not found', 404);
      if (u._id.toString() === user._id.toString()) return errorResponse('You cannot delete your own administrator account', 400);

      if (u.avatar) {
        await deleteFromCloudinary(u.avatar).catch(err => console.warn("Delete avatar failed:", err));
      }
      await User.findByIdAndDelete(id);
      return jsonResponse(null, 200, { message: 'User account deleted successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // DELETE /api/admin/contact-messages/:id
  if (action === 'contact-messages') {
    const id = path[1];
    try {
      if (!isDatabaseConnected) {
        const index = memoryContactMessages.findIndex(m => m._id === id);
        if (index === -1) return errorResponse('Message not found', 404);
        memoryContactMessages.splice(index, 1);
        return jsonResponse(null, 200, { message: 'Message deleted successfully' });
      }

      const message = await ContactMessage.findByIdAndDelete(id);
      if (!message) return errorResponse('Message not found', 404);

      return jsonResponse(null, 200, { message: 'Message deleted successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // DELETE /api/admin/newsletter-subscribers/:id
  if (action === 'newsletter-subscribers') {
    const id = path[1];
    try {
      if (!isDatabaseConnected) {
        const index = memoryNewsletterSubscribers.findIndex(s => s._id === id);
        if (index === -1) return errorResponse('Subscriber not found', 404);
        memoryNewsletterSubscribers.splice(index, 1);
        return jsonResponse(null, 200, { message: 'Subscriber removed successfully' });
      }

      const subscriber = await Newsletter.findByIdAndDelete(id);
      if (!subscriber) return errorResponse('Subscriber not found', 404);

      return jsonResponse(null, 200, { message: 'Subscriber removed successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // DELETE /api/admin/groups/:id
  if (action === 'groups') {
    const id = path[1];
    if (!id) return errorResponse('Group ID is required', 400);
    try {
      if (!isDatabaseConnected) {
        const index = memoryProductGroups.findIndex(g => g._id === id);
        if (index === -1) return errorResponse('Product Group not found', 404);
        memoryProductGroups.splice(index, 1);
        return jsonResponse(null, 200, { message: 'Product Group deleted from memory cache successfully' });
      }

      const deleted = await ProductGroup.findByIdAndDelete(id);
      if (!deleted) return errorResponse('Product Group not found', 404);
      return jsonResponse(null, 200, { message: 'Product Group deleted successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}
