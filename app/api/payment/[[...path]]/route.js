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

      // Check if it's a simulated order
      if (razorpay_order_id && razorpay_order_id.startsWith('order_mock_')) {
        return jsonResponse({ success: true, message: 'Simulated Razorpay payment verified successfully', is_mock: true });
      }

      if (!key_secret) {
        return errorResponse('Razorpay key secret not configured on server', 500);
      }

      if (razorpay_order_id && razorpay_signature) {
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

      const isPlaceholder = !key_id || !key_secret || 
        key_id.includes('YourRazorpay') || 
        key_id.startsWith('rzp_test_511416487');

      if (isPlaceholder) {
        // Create simulated Razorpay order for local testing when real API keys are not yet configured
        const mockOrder = {
          id: 'order_mock_' + Math.floor(100000 + Math.random() * 900000),
          entity: 'order',
          amount: Math.round(amount * 100),
          currency: currency || 'INR',
          receipt: 'receipt_order_' + Math.floor(100000 + Math.random() * 900000),
          status: 'created',
          is_mock: true
        };
        return jsonResponse(mockOrder, 200, { order: mockOrder, key_id: key_id || 'rzp_test_placeholder' });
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

      try {
        const razorpayOrder = await razorpay.orders.create(options);
        return jsonResponse(razorpayOrder, 200, { order: razorpayOrder, key_id });
      } catch (rzpErr) {
        console.warn('Razorpay API error, falling back to simulator if test credentials:', rzpErr);
        if (rzpErr.statusCode === 401) {
          const mockOrder = {
            id: 'order_mock_' + Math.floor(100000 + Math.random() * 900000),
            entity: 'order',
            amount: Math.round(amount * 100),
            currency: currency || 'INR',
            receipt: 'receipt_order_' + Math.floor(100000 + Math.random() * 900000),
            status: 'created',
            is_mock: true,
            auth_warning: 'Razorpay keys in .env.local failed authentication. Please add valid keys from dashboard.razorpay.com.'
          };
          return jsonResponse(mockOrder, 200, { order: mockOrder, key_id: key_id || 'rzp_test_placeholder' });
        }
        throw rzpErr;
      }
    } catch (error) {
      console.error('Razorpay Order Creation Error:', error);
      const errMsg = error.error?.description || error.description || error.message || 'Internal server error during order creation';
      return errorResponse(errMsg, 500);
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
