import { initAPI, errorResponse, jsonResponse } from '@/lib/api-middleware';
import crypto from 'crypto';
import Razorpay from 'razorpay';

// POST /api/payment/verify, /api/payment/create-order, and /api/payment/webhook
export async function POST(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  // 1. Payment Verification (Verify Client Payment Response)
  if (action === 'verify') {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
      const key_secret = process.env.RAZORPAY_KEY_SECRET;

      if (!key_secret) {
        return errorResponse('Razorpay key secret not configured on server', 500);
      }

      if (razorpay_order_id) {
        const hmac = crypto.createHmac('sha256', key_secret);
        hmac.update(razorpay_order_id + "|" + razorpay_payment_id);
        const generated_signature = hmac.digest('hex');

        if (generated_signature === razorpay_signature) {
          return jsonResponse({ success: true, message: 'Payment verified successfully' });
        } else {
          return errorResponse('Invalid payment signature', 400);
        }
      }

      // No signature to verify (payment_id only) — acknowledge as success
      return jsonResponse({ success: true, message: 'Payment acknowledged' });
    } catch (error) {
      console.error('Payment Verification Error:', error);
      return errorResponse('Internal server error during verification', 500);
    }
  }

  // 1.5. Razorpay Order Creation (Create Order on Razorpay Server)
  if (action === 'create-order') {
    try {
      const { amount, currency } = await req.json();
      const key_id = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const key_secret = process.env.RAZORPAY_KEY_SECRET;

      if (!key_id || !key_secret) {
        return errorResponse('Razorpay key credentials not configured on server', 500);
      }

      const razorpay = new Razorpay({
        key_id,
        key_secret
      });

      // Amount should be in paise
      const options = {
        amount: Math.round(amount * 100),
        currency: currency || 'INR',
        receipt: 'receipt_order_' + Math.floor(100000 + Math.random() * 900000),
        payment_capture: 1 // capture automatically
      };

      const razorpayOrder = await razorpay.orders.create(options);
      return jsonResponse(razorpayOrder, 200, { order: razorpayOrder });
    } catch (error) {
      console.error('Razorpay Order Creation Error:', error);
      return errorResponse(error.message || 'Internal server error during order creation', 500);
    }
  }

  // 1.8. Cashfree Order Creation (Create Payment Order on Cashfree Server)
  if (action === 'cashfree-order') {
    try {
      const { amount, customerName, customerEmail, customerPhone, orderId } = await req.json();
      const appId = process.env.CASHFREE_APP_ID || process.env.NEXT_PUBLIC_CASHFREE_APP_ID;
      const secretKey = process.env.CASHFREE_SECRET_KEY;
      const env = process.env.CASHFREE_ENV || process.env.NEXT_PUBLIC_CASHFREE_ENV || 'sandbox';

      if (!appId || !secretKey) {
        return errorResponse('Cashfree API credentials not configured on server', 500);
      }

      const baseUrl = env === 'production'
        ? 'https://api.cashfree.com/pg/orders'
        : 'https://sandbox.cashfree.com/pg/orders';

      const generatedOrderId = orderId || ('ORD_' + Math.floor(100000 + Math.random() * 900000));
      const cleanPhone = customerPhone ? customerPhone.replace(/\D/g, '').slice(-10) : '9999999999';

      const origin = req.headers.get('origin') || process.env.FRONTEND_URL || 'http://localhost:3000';

      const payload = {
        order_id: generatedOrderId,
        order_amount: parseFloat(amount),
        order_currency: 'INR',
        customer_details: {
          customer_id: 'cust_' + (cleanPhone || Date.now()),
          customer_name: customerName || 'Valued Customer',
          customer_email: customerEmail || 'support@mykidzo.com',
          customer_phone: cleanPhone.length === 10 ? cleanPhone : '9999999999'
        },
        order_meta: {
          return_url: `${origin}/checkout?order_id={order_id}&cf_status={order_status}`,
          notify_url: `${origin}/api/payment/cashfree-webhook`
        }
      };

      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'x-api-version': '2023-08-01',
          'x-client-id': appId,
          'x-client-secret': secretKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.payment_session_id) {
        return jsonResponse(data, 200, { payment_session_id: data.payment_session_id, order_id: generatedOrderId });
      } else {
        console.error('Cashfree Order Creation Failed:', data);
        return errorResponse(data.message || 'Failed to create Cashfree payment order', 400);
      }
    } catch (error) {
      console.error('Cashfree Order Exception:', error);
      return errorResponse(error.message || 'Internal server error creating Cashfree order', 500);
    }
  }

  // 1.9. Cashfree Order Verification
  if (action === 'cashfree-verify') {
    try {
      const { orderId } = await req.json();
      const appId = process.env.CASHFREE_APP_ID || process.env.NEXT_PUBLIC_CASHFREE_APP_ID;
      const secretKey = process.env.CASHFREE_SECRET_KEY;
      const env = process.env.CASHFREE_ENV || process.env.NEXT_PUBLIC_CASHFREE_ENV || 'sandbox';

      if (!orderId) {
        return errorResponse('Missing orderId for Cashfree verification', 400);
      }

      const baseUrl = env === 'production'
        ? `https://api.cashfree.com/pg/orders/${orderId}`
        : `https://sandbox.cashfree.com/pg/orders/${orderId}`;

      const response = await fetch(baseUrl, {
        method: 'GET',
        headers: {
          'x-api-version': '2023-08-01',
          'x-client-id': appId,
          'x-client-secret': secretKey
        }
      });

      const data = await response.json();

      if (response.ok && (data.order_status === 'PAID' || data.order_status === 'SUCCESS')) {
        const Order = (await import('@/models/Order')).default;
        const { isDatabaseConnected, memoryOrders } = await import('@/lib/db');
        const { notifyAdmins } = await import('@/lib/admin-notifier');

        if (isDatabaseConnected) {
          const existingOrder = await Order.findById(orderId);
          if (existingOrder) {
            const isPartial = existingOrder.isPartialCod || existingOrder.paymentMethod?.toLowerCase().includes('cash on delivery') || existingOrder.paymentMethod?.toLowerCase().includes('advance');
            existingOrder.status = 'Processing';
            existingOrder.paymentStatus = isPartial ? 'Partially Paid' : 'Paid';
            existingOrder.paymentMethod = isPartial ? 'Cash on Delivery' : 'Cashfree Online';
            existingOrder.razorpay_payment_id = data.cf_order_id || existingOrder.razorpay_payment_id || ('CF_' + Date.now());
            await existingOrder.save();
          }
        } else {
          const { saveMemoryOrders } = await import('@/lib/db');
          const foundOrder = memoryOrders.find(o => o._id === orderId || o.id === orderId);
          if (foundOrder) {
            const isPartial = foundOrder.isPartialCod || foundOrder.paymentMethod?.toLowerCase().includes('cash on delivery') || foundOrder.paymentMethod?.toLowerCase().includes('advance');
            foundOrder.status = 'Processing';
            foundOrder.paymentStatus = isPartial ? 'Partially Paid' : 'Paid';
            foundOrder.paymentMethod = isPartial ? 'Cash on Delivery' : 'Cashfree Online';
            foundOrder.razorpay_payment_id = data.cf_order_id || foundOrder.razorpay_payment_id || ('CF_' + Date.now());
            saveMemoryOrders();
          }
        }

        notifyAdmins({
          title: 'New Order Received 🛍️',
          message: `Order ${orderId} verified successfully via Cashfree.`,
          type: 'new_order',
          link: '/admin/dashboard?tab=orders'
        }).catch(console.error);

        return jsonResponse({ success: true, message: 'Cashfree Payment Verified Successfully', data });
      } else {
        return errorResponse(data.message || 'Cashfree payment verification pending or failed', 400);
      }
    } catch (error) {
      console.error('Cashfree Verify Exception:', error);
      return errorResponse(error.message || 'Error verifying Cashfree payment', 500);
    }
  }

  // 1.95. Cashfree Background Webhook Handler (Triggers even if user closes browser tab)
  if (action === 'cashfree-webhook') {
    try {
      const timestamp = req.headers.get('x-webhook-timestamp');
      const signature = req.headers.get('x-webhook-signature');
      const secretKey = process.env.CASHFREE_SECRET_KEY;

      const rawBody = await req.text();
      let eventPayload = {};
      try {
        eventPayload = JSON.parse(rawBody);
      } catch (e) {}

      // Signature Verification
      if (secretKey && signature && timestamp) {
        const expectedSignature = crypto
          .createHmac('sha256', secretKey)
          .update(timestamp + rawBody)
          .digest('base64');

        if (expectedSignature !== signature) {
          console.warn('Cashfree Webhook Signature Mismatch');
        }
      }

      const orderId = eventPayload?.data?.order?.order_id || eventPayload?.order_id;
      const paymentStatus = eventPayload?.data?.payment?.payment_status || eventPayload?.payment_status;

      if (orderId && (paymentStatus === 'SUCCESS' || eventPayload?.type === 'PAYMENT_SUCCESS_WEBHOOK' || eventPayload?.type === 'PAYMENT_SUCCESS')) {
        console.log(`[Cashfree Webhook] Payment SUCCESS for Order ID: ${orderId}`);
        const Order = (await import('@/models/Order')).default;
        const { isDatabaseConnected, memoryOrders } = await import('@/lib/db');
        const { notifyAdmins } = await import('@/lib/admin-notifier');

        if (isDatabaseConnected) {
          const foundOrder = await Order.findById(orderId);
          if (foundOrder) {
            foundOrder.status = 'Processing';
            foundOrder.paymentStatus = 'Paid';
            foundOrder.paymentMethod = foundOrder.paymentMethod || 'Cashfree Online';
            await foundOrder.save();

            notifyAdmins({
              title: 'New Order Received 🛍️',
              message: `${foundOrder.user || 'Customer'} placed an order of ₹${foundOrder.total} via Cashfree (Webhook).`,
              type: 'new_order',
              link: '/admin/dashboard?tab=orders'
            }).catch(console.error);
          }
        } else {
          if (Array.isArray(memoryOrders)) {
            const { saveMemoryOrders } = await import('@/lib/db');
            const foundOrder = memoryOrders.find(o => o._id === orderId || o.id === orderId);
            if (foundOrder) {
              foundOrder.status = 'Processing';
              foundOrder.paymentStatus = 'Paid';
              foundOrder.paymentMethod = 'Cashfree Online';
              saveMemoryOrders();
            }
          }
        }
      }

      return jsonResponse({ status: 'OK', message: 'Webhook received' }, 200);
    } catch (error) {
      console.error('Cashfree Webhook Error:', error);
      return jsonResponse({ status: 'OK' }, 200);
    }
  }

  // 2. Razorpay Asynchronous Webhook (Handles background order capture and verification)
  if (action === 'webhook') {
    try {
      const signature = req.headers.get('x-razorpay-signature');
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

      if (!signature) {
        return errorResponse('Signature missing in webhook request', 400);
      }
      if (!webhookSecret) {
        return errorResponse('Razorpay webhook secret not configured', 500);
      }

      // Read raw body to verify signature
      const rawBody = await req.text();

      // Verify Razorpay Webhook Signature
      const hmac = crypto.createHmac('sha256', webhookSecret);
      hmac.update(rawBody);
      const generated_signature = hmac.digest('hex');

      if (generated_signature !== signature) {
        return errorResponse('Invalid signature verification failed', 400);
      }

      const payload = JSON.parse(rawBody);
      
      // Process only payment.captured event
      if (payload.event === 'payment.captured') {
        const payment = payload.payload.payment.entity;
        const paymentId = payment.id;
        const notes = payment.notes || {};

        // If no cartItems are present, we cannot reconstruct the order
        if (!notes.cartItems) {
          console.warn('[Webhook Warning] Webhook received captured payment without cartItems notes:', paymentId);
          return jsonResponse({ success: true, message: 'Webhook acknowledged (no cartItems notes)' });
        }

        // Import models and helpers dynamically
        const Order = (await import('@/models/Order')).default;
        const Product = (await import('@/models/Product')).default;
        const Setting = (await import('@/models/Setting')).default;
        const { isDatabaseConnected } = await import('@/lib/db');
        const { notifyAdmins } = await import('@/lib/admin-notifier');

        // Check if order already exists in database using paymentId or notes.orderId
        let existingOrder = null;
        if (isDatabaseConnected) {
          existingOrder = await Order.findOne({
            $or: [
              { razorpay_payment_id: paymentId },
              ...(notes.orderId ? [{ _id: notes.orderId }] : [])
            ]
          });
        } else {
          const { memoryOrders } = await import('@/lib/db');
          existingOrder = memoryOrders.find(o =>
            o.razorpay_payment_id === paymentId ||
            (notes.orderId && o._id === notes.orderId)
          );
        }

        if (existingOrder) {
          // If order exists and is already marked Paid, skip duplicate creation
          if (existingOrder.paymentStatus === 'Paid') {
            console.log(`[Webhook Info] Order for payment ${paymentId} already exists and is Paid.`);
            return jsonResponse({ success: true, message: 'Order already paid and exists' });
          }

          // Update existing pending order to Paid and Processing
          existingOrder.paymentStatus = 'Paid';
          existingOrder.status = 'Processing';
          existingOrder.razorpay_payment_id = paymentId;

          // Decrement product inventory stock levels
          let isStockDecremented = existingOrder.isStockDecremented || false;
          if (!isStockDecremented) {
            if (isDatabaseConnected) {
              for (const item of existingOrder.itemsList || []) {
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
              for (const item of existingOrder.itemsList || []) {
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
            }
            isStockDecremented = true;
          }

          if (isDatabaseConnected) {
            await Order.findByIdAndUpdate(existingOrder._id, {
              paymentStatus: 'Paid',
              status: 'Processing',
              razorpay_payment_id: paymentId,
              isStockDecremented: isStockDecremented
            });
            console.log(`[Webhook Success] Updated pre-created order ${existingOrder._id} to Paid and Processing.`);
          } else {
            existingOrder.isStockDecremented = isStockDecremented;
            console.log(`[Webhook Success - Memory] Updated pre-created order ${existingOrder._id} to Paid in memory.`);
          }

          // Trigger push notifications for the admin dashboard
          const name = notes.name || 'A customer';
          const totalAmount = `₹${payment.amount / 100}`;
          notifyAdmins({
            title: 'New Order Received 🛍️',
            message: `${name} placed a new order of ${totalAmount} via Razorpay (Webhook verified).`,
            type: 'new_order',
            link: '/admin/dashboard?tab=orders'
          }).catch(err => console.error('[Webhook Notification Error]', err));

          return jsonResponse({ success: true, message: 'Order successfully updated' });
        }

        // --- Fallback: Create new order if it was not pre-created ---

        // Fetch invoice settings and generate serial number
        let invoiceSettings = {
          companyName: 'Mykidzo Store',
          companyLogo: '',
          companyStreet: 'Kuriyedam, Ayikkarapadi',
          companyCity: 'Malappuram',
          companyState: 'Kerala',
          companyPin: '673637',
          companyEmail: 'support@mykidzo.com',
          companyPhone: '+91 75108 21228',
          invoicePrefix: 'MKO',
          nextInvoiceNum: 1
        };

        if (isDatabaseConnected) {
          const dbSetting = await Setting.findOne({ key: 'invoice_settings' });
          if (dbSetting && dbSetting.value) {
            invoiceSettings = { ...invoiceSettings, ...dbSetting.value };
          }
        }

        const prefix = invoiceSettings.invoicePrefix || 'SPO';
        const serialNum = invoiceSettings.nextInvoiceNum || 1;
        const invoiceNumber = `${prefix}${String(serialNum).padStart(6, '0')}`;

        // Increment and save next invoice number
        invoiceSettings.nextInvoiceNum = serialNum + 1;
        if (isDatabaseConnected) {
          await Setting.findOneAndUpdate(
            { key: 'invoice_settings' },
            { value: invoiceSettings },
            { upsert: true }
          );
        }

        // Reconstruct items list by reading details from database
        const rawCartItems = notes.cartItems.split('|'); // format: id:qty:size:color
        const itemsList = [];

        for (const rawItem of rawCartItems) {
          if (!rawItem) continue;
          const [productId, qtyStr, size, color] = rawItem.split(':');
          const qty = parseInt(qtyStr) || 1;

          let productDetails = { name: 'Unknown Product', price: (payment.amount / 100) - (parseFloat(notes.shippingCharge) || 0), image: '' };
          
          if (isDatabaseConnected && productId) {
            const dbProd = await Product.findById(productId);
            if (dbProd) {
              // Find variant price if available
              let price = dbProd.price;
              if (size && dbProd.variants) {
                const matchedVariant = dbProd.variants.find(v => v.name === size);
                if (matchedVariant && matchedVariant.price) {
                  price = matchedVariant.price;
                }
              }
              let resolvedImage = '';
              if (color) {
                const matchedColor = dbProd.colors?.find(c => c.name.toLowerCase() === color.toLowerCase());
                if (matchedColor && matchedColor.image) {
                  resolvedImage = matchedColor.image;
                } else {
                  const matchedTexture = dbProd.textures?.find(t => t.name.toLowerCase() === color.toLowerCase());
                  if (matchedTexture && matchedTexture.image) {
                    resolvedImage = matchedTexture.image;
                  }
                }
              }
              if (!resolvedImage) {
                resolvedImage = dbProd.colors?.find(c => c.image)?.image || 
                                dbProd.textures?.find(t => t.image)?.image || 
                                dbProd.image || '';
              }
              productDetails = {
                name: dbProd.name,
                price: price,
                image: resolvedImage
              };
            }
          }

          itemsList.push({
            productId: productId,
            name: productDetails.name,
            qty: qty,
            price: productDetails.price,
            image: productDetails.image,
            size: size || '',
            color: color || ''
          });
        }

        const orderId = 'ORD_' + Math.floor(100000 + Math.random() * 900000);
        let isStockDecremented = false;

        // Decrement product inventory stock levels
        if (isDatabaseConnected) {
          for (const item of rawCartItems) {
            if (!item) continue;
            const [productId, qtyStr, size, color] = item.split(':');
            const qty = parseInt(qtyStr) || 1;

            if (productId) {
              const product = await Product.findById(productId);
              if (product && product.inventory) {
                let updated = false;
                product.inventory.forEach(i => {
                  if (
                    (i.variant || '').toLowerCase() === (size || '').toLowerCase() &&
                    (i.color || '').toLowerCase() === (color || '').toLowerCase()
                  ) {
                    i.stock = Math.max(0, i.stock - qty);
                    updated = true;
                  }
                });
                if (updated) {
                  await product.save();
                  isStockDecremented = true;
                }
              }
            }
          }
        }

        const finalOrder = {
          _id: orderId,
          razorpay_payment_id: paymentId,
          invoiceNumber,
          user: notes.name || 'Anonymous Customer',
          email: notes.email || '',
          phone: notes.phone || '',
          total: payment.amount / 100,
          shippingCharge: parseFloat(notes.shippingCharge) || 0,
          discount: parseFloat(notes.discount) || 0,
          couponCode: notes.couponCode || '',
          status: 'Processing',
          paymentStatus: 'Paid',
          paymentMethod: 'Razorpay',
          isStockDecremented,
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
          date: new Date().toISOString().split('T')[0],
          address: {
            street: notes.street || '',
            city: notes.city || '',
            state: notes.state || '',
            pincode: notes.pincode || '',
            country: 'India'
          },
          itemsList,
          isGuest: notes.isGuest === 'true',
          userId: notes.userId || null,
          companyDetails: {
            companyName: invoiceSettings.companyName || 'Mykidzo Store',
            companyLogo: invoiceSettings.companyLogo || '',
            companyStreet: invoiceSettings.companyStreet || 'Mullonkal building, Therthally, Alakode',
            companyCity: invoiceSettings.companyCity || 'Kannur',
            companyState: invoiceSettings.companyState || 'Kerala',
            companyPin: invoiceSettings.companyPin || '670571',
            companyEmail: invoiceSettings.companyEmail || 'support@mykidzo.com',
            companyPhone: invoiceSettings.companyPhone || '+91 75108 21228'
          }
        };

        // Save order to MongoDB database
        if (isDatabaseConnected) {
          await Order.create(finalOrder);
          console.log(`[Webhook Success] Asynchronously created order ${orderId} for payment ${paymentId}`);
        } else {
          const { memoryOrders } = await import('@/lib/db');
          memoryOrders.push({
            ...finalOrder,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          console.log(`[Webhook Success - Memory fallback] Saved order ${orderId} to memory cache for payment ${paymentId}`);
        }

        // Trigger push notifications for the admin dashboard
        const name = notes.name || 'A customer';
        const totalAmount = `₹${payment.amount / 100}`;
        notifyAdmins({
          title: 'New Order Received 🛍️',
          message: `${name} placed a new order of ${totalAmount} via Razorpay (Webhook verified).`,
          type: 'new_order',
          link: '/admin/dashboard?tab=orders'
        }).catch(err => console.error('[Webhook Notification Error]', err));
      }

      return jsonResponse({ success: true, message: 'Webhook processed successfully' });
    } catch (error) {
      console.error('Razorpay Webhook Processing Error:', error);
      return errorResponse('Internal server error during webhook processing', 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}
