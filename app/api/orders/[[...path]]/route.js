import { initAPI, getAuthenticatedUser, errorResponse, jsonResponse } from '@/lib/api-middleware';
import Order from '@/models/Order';
import User from '@/models/User';
import Setting from '@/models/Setting';
import Product from '@/models/Product';
import { isDatabaseConnected, memoryOrders, memorySettings, memoryUsers, saveMemoryOrders, saveMemoryProducts } from '@/lib/db';
import { notifyAdmins } from '@/lib/admin-notifier';
import { NextResponse } from 'next/server';

// Public tracking only needs status/shipping info; never send customer contact or address details.
const toPublicTrackingOrder = (order) => {
  const o = order && typeof order.toObject === 'function' ? order.toObject() : (order || {});
  const cd = (o.companyDetails && typeof o.companyDetails === 'object') ? o.companyDetails : {};
  return {
    _id: o._id || o.id,
    invoiceNumber: o.invoiceNumber,
    status: o.status,
    date: o.date,
    createdAt: o.createdAt,
    total: o.total,
    trackingId: o.trackingId,
    trackingUrl: o.trackingUrl,
    courierPartner: o.courierPartner,
    companyDetails: { trackingId: cd.trackingId, trackingUrl: cd.trackingUrl, courierPartner: cd.courierPartner },
    itemsList: (Array.isArray(o.itemsList) ? o.itemsList : []).filter(Boolean).map(item => ({
      name: item.name, image: item.image, price: item.price, qty: item.qty, size: item.size, color: item.color
    }))
  };
};

// GET /api/orders
export async function GET(req, { params }) {
  await initAPI();

  // Public Order Tracking via query parameter ?search=ORD_... or AWB / Invoice Number / Phone
  const { searchParams } = new URL(req.url);
  const searchQuery = searchParams.get('search')?.trim();

  if (searchQuery) {
    // Order IDs, invoice numbers, AWBs and phones only use these characters; anything else
    // (e.g. "|" or ".*") could turn the lookup into a wildcard that exposes other orders.
    if (!/^[\w\-#\/+ ]{3,64}$/.test(searchQuery)) {
      return jsonResponse([]);
    }
    try {
      const qLower = searchQuery.toLowerCase();
      const qClean = searchQuery.replace(/\D/g, '');

      if (!isDatabaseConnected) {
        const matched = memoryOrders.filter(o => {
          if (!o || o.status === 'Pending Payment') return false;
          const matchesId = (o._id && o._id.toLowerCase() === qLower);
          const matchesInvoice = (o.invoiceNumber && o.invoiceNumber.toLowerCase() === qLower);
          const matchesTracking = (o.trackingId && o.trackingId.toLowerCase() === qLower) ||
            (o.companyDetails?.trackingId && o.companyDetails.trackingId.toLowerCase() === qLower);
          const matchesPhone = qClean.length >= 10 && o.phone && o.phone.replace(/\D/g, '').includes(qClean);
          return matchesId || matchesInvoice || matchesTracking || matchesPhone;
        });
        return jsonResponse(matched.map(toPublicTrackingOrder));
      } else {
        const orConditions = [
          { _id: searchQuery },
          { invoiceNumber: { $regex: new RegExp(`^${searchQuery}$`, 'i') } },
          { trackingId: { $regex: new RegExp(`^${searchQuery}$`, 'i') } }
        ];
        if (qClean.length >= 10) {
          orConditions.push({ phone: { $regex: qClean } });
        }
        const matched = await Order.find({
          status: { $ne: 'Pending Payment' },
          $or: orConditions
        }).sort({ createdAt: -1 });
        return jsonResponse(matched.map(toPublicTrackingOrder));
      }
    } catch (searchErr) {
      return errorResponse(searchErr.message, 500);
    }
  }

  const user = await getAuthenticatedUser(req);
  if (!user) return errorResponse('Not authorized to access orders', 401);

  try {
    if (user.role === 'admin') {
      // Purge the Mykidzo Administrator test order (#568352) if present, protecting Rasheed Muhammedkutty
      try {
        if (!isDatabaseConnected) {
          const initLen = memoryOrders.length;
          for (let i = memoryOrders.length - 1; i >= 0; i--) {
            const o = memoryOrders[i];
            const userName = (o.user || '').toLowerCase();
            const isRasheed = userName.includes('rasheed') || userName.includes('muhammedkutty');
            const isTestAdmin = (o._id && String(o._id).includes('568352')) ||
              (o.email === 'admin@mykidzo.com' && userName.includes('administrator'));
            if (isTestAdmin && !isRasheed) {
              memoryOrders.splice(i, 1);
            }
          }
          if (memoryOrders.length !== initLen) saveMemoryOrders();
        } else {
          const testOrders = await Order.find({
            $or: [
              { _id: { $regex: /568352/i } },
              { email: 'admin@mykidzo.com', total: 420 }
            ]
          });
          for (const to of testOrders) {
            const userName = (to.user || '').toLowerCase();
            const isRasheed = userName.includes('rasheed') || userName.includes('muhammedkutty');
            if (!isRasheed) {
              await Order.findByIdAndDelete(to.id || to._id).catch(() => {});
            }
          }
        }
      } catch (purgeErr) {
        console.warn('Purge test order error:', purgeErr);
      }

      // Admin: retrieve all orders
      const rawList = isDatabaseConnected ? (await Order.find({}).sort({ createdAt: -1 })) : [...memoryOrders].reverse();
      const finalOrders = rawList.map(o => {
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
      }).filter(o => {
        const userName = (o.user || '').toLowerCase();
        const isRasheed = userName.includes('rasheed') || userName.includes('muhammedkutty');
        if (isRasheed) return true; // KEEP Rasheed Muhammedkutty
        const isTestAdmin = (o._id && String(o._id).includes('568352')) ||
          (o.email === 'admin@mykidzo.com' && userName.includes('administrator'));
        return !isTestAdmin;
      });
      return jsonResponse(finalOrders);
    } else {
      // Normal Customer: retrieve only their confirmed orders
      const userEmail = user.email?.toLowerCase().trim();
      const userPhone = user.phone?.trim();
      const userIdStr = user._id.toString();

      if (!isDatabaseConnected) {
        const filtered = memoryOrders.filter(o => 
          (o.userId === userIdStr || 
          (userEmail && o.email?.toLowerCase().trim() === userEmail) ||
          (userPhone && o.phone?.trim() === userPhone)) &&
          (o.status !== 'Pending Payment' || o.paymentStatus === 'Paid' || o.paymentStatus === 'Partially Paid' || o.paymentMethod?.toLowerCase().includes('cod') || o.paymentMethod?.toLowerCase().includes('razorpay') || o.paymentMethod?.toLowerCase().includes('cashfree'))
        );
        return jsonResponse([...filtered].reverse());
      }

      const orConditions = [{ userId: userIdStr }];
      if (userEmail) orConditions.push({ email: userEmail });
      if (userPhone) orConditions.push({ phone: userPhone });

      const userOrders = await Order.find({
        $and: [
          { $or: orConditions },
          {
            $or: [
              { status: { $ne: 'Pending Payment' } },
              { paymentStatus: { $in: ['Paid', 'Partially Paid'] } },
              { paymentMethod: { $regex: /cod|cash|razorpay|cashfree/i } }
            ]
          }
        ]
      }).sort({ createdAt: -1 });

      return jsonResponse(userOrders);
    }
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

// POST /api/orders and /api/orders/sync
export async function POST(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  // POST /api/orders/sync
  if (action === 'sync') {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse('Not authorized to sync orders', 401);

    try {
      const { orders } = await req.json();
      if (!orders || !Array.isArray(orders)) {
        return errorResponse('Invalid orders sync array', 400);
      }

      const userEmail = user.email?.toLowerCase().trim();
      const userPhone = user.phone?.trim();
      const userIdStr = user._id.toString();

      // Filter to make sure user only syncs orders that match their email or phone
      const verifiedOrders = orders.filter(o => 
        (userEmail && o.email?.toLowerCase().trim() === userEmail) ||
        (userPhone && o.phone?.trim() === userPhone)
      );

      // Automatically link any existing guest orders in database/memory matching user's email or phone
      if (isDatabaseConnected) {
        const queryConditions = [];
        if (userEmail) queryConditions.push({ email: userEmail });
        if (userPhone) queryConditions.push({ phone: userPhone });

        if (queryConditions.length > 0) {
          await Order.updateMany(
            {
              $and: [
                { $or: queryConditions },
                {
                  $or: [
                    { isGuest: true },
                    { userId: null },
                    { userId: { $exists: false } }
                  ]
                }
              ]
            },
            {
              $set: {
                userId: userIdStr,
                isGuest: false
              }
            }
          );
        }
      } else {
        memoryOrders.forEach(o => {
          if (
            ((userEmail && o.email?.toLowerCase().trim() === userEmail) ||
             (userPhone && o.phone?.trim() === userPhone)) &&
            (o.isGuest || !o.userId)
          ) {
            o.userId = userIdStr;
            o.isGuest = false;
          }
        });
      }

      if (!isDatabaseConnected) {
        for (const orderData of verifiedOrders) {
          const matched = memoryOrders.find(o => o._id === orderData._id);
          if (!matched) {
            const syncedOrder = {
              ...orderData,
              userId: userIdStr,
              isGuest: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            memoryOrders.push(syncedOrder);
          } else if (matched.isGuest || !matched.userId) {
            matched.userId = userIdStr;
            matched.isGuest = false;
          }
        }

        const filtered = memoryOrders.filter(o => {
          const belongsToUser = (o.userId === userIdStr || 
            (userEmail && o.email?.toLowerCase().trim() === userEmail) ||
            (userPhone && o.phone?.trim() === userPhone));
          if (!belongsToUser) return false;
          if (o.status === 'Pending Payment') return false;
          const isCOD = o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'COD' || o.isPartialCod || /cod|cash/i.test(o.paymentMethod || '');
          const isPaid = o.paymentStatus === 'Paid' || o.paymentStatus === 'Partially Paid';
          return isCOD || isPaid;
        });
        return jsonResponse([...filtered].reverse());
      }

      for (const orderData of verifiedOrders) {
        const exists = await Order.findById(orderData._id);
        if (!exists) {
          await Order.create({
            ...orderData,
            userId: userIdStr,
            isGuest: false
          });
        } else if (exists.isGuest || !exists.userId) {
          exists.userId = userIdStr;
          exists.isGuest = false;
          await exists.save();
        }
      }

      const orConditions = [{ userId: userIdStr }];
      if (userEmail) orConditions.push({ email: userEmail });
      if (userPhone) orConditions.push({ phone: userPhone });

      const userOrders = await Order.find({
        $and: [
          { $or: orConditions },
          {
            $or: [
              { status: { $ne: 'Pending Payment' } },
              { paymentMethod: { $regex: /cod|cash/i } },
              { isPartialCod: true },
              { paymentStatus: { $in: ['Paid', 'Partially Paid'] } }
            ]
          }
        ]
      }).sort({ createdAt: -1 });

      return jsonResponse(userOrders);
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // POST /api/orders (Standard place order)
  try {
    const orderData = await req.json();
    if (!orderData || !orderData._id) {
      return errorResponse('Invalid order data or ID missing', 400);
    }

    const user = await getAuthenticatedUser(req);
    let userId = user ? user._id.toString() : null;
    let isGuest = !user;

    // Secondary email-match fallback if token wasn't passed but user exists in database
    if (!userId && orderData.email) {
      const orderEmail = orderData.email.toLowerCase().trim();
      if (isDatabaseConnected) {
        const matchingUser = await User.findOne({ email: orderEmail });
        if (matchingUser) {
          userId = matchingUser._id.toString();
          isGuest = false;
        }
      } else {
        const matchingUser = memoryUsers.find(u => u.email?.toLowerCase().trim() === orderEmail);
        if (matchingUser) {
          userId = matchingUser._id;
          isGuest = false;
        }
      }
    }

    // Check if order already exists in database or memory cache
    let exists = null;
    if (isDatabaseConnected) {
      exists = await Order.findById(orderData._id);
    } else {
      exists = memoryOrders.find(o => o._id === orderData._id);
    }

    let invoiceNumber = '';
    let companyDetails = {};

    if (exists && exists.invoiceNumber) {
      // Reuse existing invoice number and details
      invoiceNumber = exists.invoiceNumber;
      companyDetails = exists.companyDetails || {};
    } else {
      // Fetch latest invoice_settings from database
      let invoiceSettings = {
        companyName: 'Mykidzo Store',
        companyLogo: '',
        companyStreet: 'Kechery',
        companyCity: 'Thrissur District',
        companyState: 'Kerala',
        companyPin: '680 501',
        companyEmail: 'support@mykidzo.com',
        companyPhone: '+91 89218 52923',
        invoicePrefix: 'MKO',
        nextInvoiceNum: 1
      };

      if (isDatabaseConnected) {
        const dbSetting = await Setting.findOne({ key: 'invoice_settings' });
        if (dbSetting && dbSetting.value) {
          invoiceSettings = { ...invoiceSettings, ...dbSetting.value };
        }
      } else {
        const memSetting = memorySettings.find(s => s.key === 'invoice_settings');
        if (memSetting && memSetting.value) {
          invoiceSettings = { ...invoiceSettings, ...memSetting.value };
        }
      }

      const prefix = invoiceSettings.invoicePrefix || 'MKO';
      const serialNum = invoiceSettings.nextInvoiceNum || 1;
      invoiceNumber = `${prefix}${String(serialNum).padStart(6, '0')}`;

      // Increment and save next invoice number
      invoiceSettings.nextInvoiceNum = serialNum + 1;
      if (isDatabaseConnected) {
        await Setting.findOneAndUpdate(
          { key: 'invoice_settings' },
          { value: invoiceSettings },
          { upsert: true }
        );
      } else {
        const idx = memorySettings.findIndex(s => s.key === 'invoice_settings');
        if (idx !== -1) {
          memorySettings[idx].value = invoiceSettings;
        } else {
          memorySettings.push({ key: 'invoice_settings', value: invoiceSettings });
        }
      }

      companyDetails = {
        companyName: invoiceSettings.companyName || 'Mykidzo Store',
        companyLogo: invoiceSettings.companyLogo || '',
        companyStreet: invoiceSettings.companyStreet || 'Kechery',
        companyCity: invoiceSettings.companyCity || 'Thrissur District',
        companyState: invoiceSettings.companyState || 'Kerala',
        companyPin: invoiceSettings.companyPin || '680 501',
        companyEmail: invoiceSettings.companyEmail || 'support@mykidzo.com',
        companyPhone: invoiceSettings.companyPhone || '+91 89218 52923'
      };
    }

    const utmData = orderData.utmData || (exists && exists.companyDetails?.utmData) || (exists && exists.utmData) || {};

    const totalAmountVal = Number(orderData.total) || 0;
    let advanceAmount = orderData.advanceAmount;
    let remainingAmount = orderData.remainingAmount;
    let isPartialCod = Boolean(orderData.isPartialCod);
    let codPercent = orderData.codPercent || 0;

    if (isPartialCod || orderData.paymentMethod === 'Cash on Delivery') {
      isPartialCod = true;
      codPercent = 30;
      advanceAmount = (orderData.advanceAmount && orderData.advanceAmount < totalAmountVal)
        ? orderData.advanceAmount
        : Math.round(totalAmountVal * 0.3);
      remainingAmount = Math.max(0, totalAmountVal - advanceAmount);
    }

    const finalOrder = {
      ...orderData,
      advanceAmount,
      remainingAmount,
      isPartialCod,
      codPercent,
      invoiceNumber,
      userId: userId || orderData.userId || null,
      isGuest: userId ? false : (orderData.isGuest !== undefined ? orderData.isGuest : isGuest),
      companyDetails: {
        ...companyDetails,
        utmData
      },
      utmData
    };

    // Decrement stock if status transitions to Processing (paid/active order) and not already decremented
    let isStockDecremented = finalOrder.isStockDecremented || (exists && exists.isStockDecremented) || false;
    if (finalOrder.status === 'Processing' && !isStockDecremented) {
      if (isDatabaseConnected) {
        const Product = (await import('@/models/Product')).default;
        for (const item of finalOrder.itemsList || []) {
          const pId = item.productId || item._id;
          if (pId) {
            const product = await Product.findById(pId);
            if (product && product.inventory) {
              let updated = false;
              product.inventory.forEach(i => {
                if (
                  (i.variant || '').toLowerCase() === (item.size || '').toLowerCase() &&
                  (i.color || '').toLowerCase() === (item.color || '').toLowerCase()
                ) {
                  i.stock = Math.max(0, i.stock - item.qty);
                  updated = true;
                }
              });
              if (updated) {
                await product.save();
              }
            }
          }
        }
      } else {
        const { memoryProducts } = await import('@/lib/db');
        for (const item of finalOrder.itemsList || []) {
          const pId = item.productId || item._id;
          const p = memoryProducts.find(x => x._id === pId);
          if (p && p.inventory) {
            const invItem = p.inventory.find(inv => 
              (inv.variant || '').toLowerCase() === (item.size || '').toLowerCase() && 
              (inv.color || '').toLowerCase() === (item.color || '').toLowerCase()
            );
            if (invItem) {
              invItem.stock = Math.max(0, invItem.stock - item.qty);
            }
          }
        }
        saveMemoryProducts();
      }
      isStockDecremented = true;
    }
    finalOrder.isStockDecremented = isStockDecremented;

    if (!isDatabaseConnected) {
      const existsIndex = memoryOrders.findIndex(o => o._id === finalOrder._id);
      if (existsIndex !== -1) {
        memoryOrders[existsIndex] = { ...memoryOrders[existsIndex], ...finalOrder, updatedAt: new Date().toISOString() };
      } else {
        memoryOrders.push({
          ...finalOrder,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
      saveMemoryOrders();

      try {
        const isCOD = finalOrder.paymentMethod === 'Cash on Delivery' || finalOrder.paymentMethod === 'COD' || /cod|cash/i.test(finalOrder.paymentMethod || '');
        const orderTypeMsg = isCOD ? 'via Cash on Delivery (COD)' : 'via Online Payment';
        notifyAdmins({
          title: isCOD ? 'New COD Order Received 🛍️' : 'New Order Received 🛍️',
          message: `${finalOrder.user || 'A customer'} placed a new order of ₹${finalOrder.total} ${orderTypeMsg}.`,
          type: 'new_order',
          link: '/admin/dashboard?tab=orders'
        }).catch(err => console.error('[Order Notification Error]', err));
      } catch (e) {
        console.warn('Failed to dispatch admin notification:', e);
      }

      return jsonResponse(finalOrder, 201);
    }

    // If this order has a razorpay_payment_id, check for an existing order with that payment ID first
    // This prevents duplicate orders when both the frontend POST and the Razorpay webhook race each other
    if (finalOrder.razorpay_payment_id && finalOrder.razorpay_payment_id !== 'PENDING_PAYMENT' && finalOrder.razorpay_payment_id !== 'COD_ORDER') {
      const paymentDuplicate = await Order.findOne({ razorpay_payment_id: finalOrder.razorpay_payment_id });
      if (paymentDuplicate && paymentDuplicate._id !== finalOrder._id) {
        console.log(`[Orders API] Duplicate order blocked: payment ${finalOrder.razorpay_payment_id} already has order ${paymentDuplicate._id}`);
        return jsonResponse(paymentDuplicate, 200);
      }
    }

    let resultOrder;
    if (exists) {
      resultOrder = await Order.findByIdAndUpdate(finalOrder._id, finalOrder, { new: true });
    } else {
      resultOrder = await Order.create(finalOrder);
    }

    try {
      const isCOD = finalOrder.paymentMethod === 'Cash on Delivery' || finalOrder.paymentMethod === 'COD' || /cod|cash/i.test(finalOrder.paymentMethod || '');
      const orderTypeMsg = isCOD ? 'via Cash on Delivery (COD)' : 'via Online Payment';
      notifyAdmins({
        title: isCOD ? 'New COD Order Received 🛍️' : 'New Order Received 🛍️',
        message: `${finalOrder.user || 'A customer'} placed a new order of ₹${finalOrder.total} ${orderTypeMsg}.`,
        type: 'new_order',
        link: '/admin/dashboard?tab=orders'
      }).catch(err => console.error('[Order Notification Error]', err));
    } catch (e) {
      console.warn('Failed to dispatch admin notification:', e);
    }

    return jsonResponse(resultOrder, 201);
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

// PUT /api/orders/:id, /api/orders/:id/status, /api/orders/:id/tracking
export async function PUT(req, { params }) {
  await initAPI();
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    return errorResponse('Not authorized as an admin', 401);
  }

  const path = (await params).path || [];
  const id = path[0];
  const subAction = path[1];

  if (!id) return errorResponse('Order ID is required', 400);

  if (!subAction || subAction === 'status' || subAction === 'tracking') {
    try {
      const body = await req.json();
      const { status, trackingId, courierPartner, trackingUrl } = body;

      if (!status && trackingId === undefined && courierPartner === undefined && trackingUrl === undefined) {
        return errorResponse('No update data provided', 400);
      }

      if (!isDatabaseConnected) {
        const index = memoryOrders.findIndex(o => o._id === id || o.id === id);
        if (index === -1) return errorResponse('Order not found in memory cache', 404);
        
        if (status !== undefined) memoryOrders[index].status = status;
        if (trackingId !== undefined) memoryOrders[index].trackingId = trackingId;
        if (courierPartner !== undefined) memoryOrders[index].courierPartner = courierPartner;
        if (trackingUrl !== undefined) memoryOrders[index].trackingUrl = trackingUrl;

        const existingCompanyDetails = memoryOrders[index].companyDetails || {};
        memoryOrders[index].companyDetails = {
          ...existingCompanyDetails,
          ...(trackingId !== undefined ? { trackingId } : {}),
          ...(courierPartner !== undefined ? { courierPartner } : {}),
          ...(trackingUrl !== undefined ? { trackingUrl } : {})
        };

        memoryOrders[index].updatedAt = new Date().toISOString();
        saveMemoryOrders();
        return jsonResponse(memoryOrders[index], 200, { message: 'Order updated successfully' });
      }

      const orderDoc = await Order.findById(id);
      if (!orderDoc) return errorResponse('Order not found', 404);

      const updatePayload = {};
      if (status !== undefined) updatePayload.status = status;
      if (trackingId !== undefined) updatePayload.trackingId = trackingId;
      if (courierPartner !== undefined) updatePayload.courierPartner = courierPartner;
      if (trackingUrl !== undefined) updatePayload.trackingUrl = trackingUrl;

      const existingCompanyDetails = (orderDoc.companyDetails && typeof orderDoc.companyDetails === 'object') ? orderDoc.companyDetails : {};
      updatePayload.companyDetails = {
        ...existingCompanyDetails,
        ...(trackingId !== undefined ? { trackingId } : {}),
        ...(courierPartner !== undefined ? { courierPartner } : {}),
        ...(trackingUrl !== undefined ? { trackingUrl } : {})
      };

      const updatedOrder = await Order.findByIdAndUpdate(
        id,
        updatePayload,
        { new: true }
      );
      if (!updatedOrder) return errorResponse('Order not found', 404);

      return jsonResponse(updatedOrder, 200, { message: 'Order updated successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}

// DELETE /api/orders/:id
export async function DELETE(req, { params }) {
  await initAPI();
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    return errorResponse('Not authorized as an admin', 401);
  }

  const path = (await params).path || [];
  const id = path[0];

  if (!id) return errorResponse('Order ID is required', 400);

  try {
    if (!isDatabaseConnected) {
      const idx = memoryOrders.findIndex(o => o._id === id || o.id === id);
      if (idx !== -1) {
        memoryOrders.splice(idx, 1);
        saveMemoryOrders();
        return jsonResponse({ message: 'Order deleted successfully' }, 200);
      }
      return errorResponse('Order not found', 404);
    }

    const order = await Order.findById(id);
    if (!order) {
      const byDirect = await Order.findOne({ $or: [{ id }, { _id: id }] });
      if (!byDirect) {
        return errorResponse('Order not found', 404);
      }
      await Order.findByIdAndDelete(byDirect.id || byDirect._id);
      return jsonResponse({ message: 'Order deleted successfully' }, 200);
    }

    await Order.findByIdAndDelete(order.id || order._id || id);
    return jsonResponse({ message: 'Order deleted successfully' }, 200);
  } catch (err) {
    console.error('Order deletion error:', err);
    return errorResponse(err.message, 500);
  }
}
