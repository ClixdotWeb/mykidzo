export const dynamic = 'force-dynamic';

import { initAPI, errorResponse, jsonResponse } from '@/lib/api-middleware';
import ContactMessage from '@/models/ContactMessage';
import Newsletter from '@/models/Newsletter';
import Banner from '@/models/Banner';
import Setting from '@/models/Setting';
import { isDatabaseConnected, memoryContactMessages, memoryNewsletterSubscribers, memoryBanners, memorySettings, loadCustomBanners } from '@/lib/db';
import { NextResponse } from 'next/server';
import { notifyAdmins } from '@/lib/admin-notifier';

// GET /api/public/banners
export async function GET(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  if (action === 'banners') {
    try {
      const isLegacyDummyUrl = (url) => {
        if (!url || typeof url !== 'string') return true;
        const u = url.toLowerCase();
        return u.includes('/assets/b1') || 
               u.includes('/assets/b2') || 
               u.includes('/assets/b3') || 
               u.includes('/assets/slide') || 
               u.includes('unsplash.com');
      };

      const sanitizeBannerList = (list) => {
        if (!Array.isArray(list)) return [];
        return list.map(b => {
          const img = isLegacyDummyUrl(b.image) ? '' : b.image;
          const mob = isLegacyDummyUrl(b.mobileImage) ? '' : b.mobileImage;
          return {
            ...b,
            image: img || mob,
            mobileImage: mob || img
          };
        }).filter(b => Boolean(b.image || b.mobileImage));
      };

      if (!isDatabaseConnected) {
        const fresh = loadCustomBanners();
        const finalBanners = sanitizeBannerList(fresh.length > 0 ? fresh : memoryBanners);
        const res = jsonResponse(finalBanners);
        res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return res;
      }
      const banners = await Banner.find({}).sort({ id: 1 });
      const freshBanners = loadCustomBanners();
      const rawBanners = (Array.isArray(banners) && banners.length > 0) ? banners : (freshBanners.length > 0 ? freshBanners : memoryBanners);
      const sanitized = sanitizeBannerList(rawBanners);
      const res = jsonResponse(sanitized);
      res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      return res;
    } catch (err) {
      console.error('Get Banners Error:', err);
      const res = jsonResponse(memoryBanners);
      res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      return res;
    }
  }

  // Settings that must never be exposed publicly (visitor IPs, API tokens)
  const PRIVATE_SETTING_KEYS = ['meta_pixel_events_log', 'meta_pixel_settings'];

  // GET /api/public/settings
  if (action === 'settings') {
    try {
      if (!isDatabaseConnected) {
        const result = {};
        memorySettings.forEach(s => { if (!PRIVATE_SETTING_KEYS.includes(s.key)) result[s.key] = s.value; });
        return jsonResponse(result);
      }
      const settings = await Setting.find({});
      const result = {};
      settings.forEach(s => { if (!PRIVATE_SETTING_KEYS.includes(s.key)) result[s.key] = s.value; });
      return jsonResponse(result);
    } catch (err) {
      return jsonResponse({ free_shipping_threshold: 600 });
    }
  }

  return errorResponse('API endpoint not found', 404);
}

// POST /api/public/contact, /api/public/newsletter
export async function POST(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  if (action === 'contact') {
    try {
      const { name, email, subject, message } = await req.json();

      if (!name || !email || !message) {
        return errorResponse('Please provide all required fields (Name, Email, and Message).', 400);
      }

      if (!isDatabaseConnected) {
        const newMessage = {
          _id: 'mem_' + Date.now() + Math.random().toString(36).substr(2, 5),
          name,
          email,
          subject: subject || 'General Inquiry',
          message,
          status: 'unread',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        memoryContactMessages.push(newMessage);

        notifyAdmins({
          title: 'New Lead Message 💬',
          message: `Inquiry from ${name} (${email}) on "${subject || 'General Inquiry'}": "${message.length > 60 ? message.substring(0, 60) + '...' : message}"`,
          type: 'new_lead',
          link: '/admin/dashboard?tab=leads-inbox'
        }).catch(console.error);

        return jsonResponse(newMessage, 201, {
          message: 'Your inquiry has been received (Memory Mode)! We will get back to you shortly.'
        });
      }

      const newMessage = await ContactMessage.create({
        name,
        email,
        subject: subject || 'General Inquiry',
        message
      });

      notifyAdmins({
        title: 'New Lead Message 💬',
        message: `Inquiry from ${name} (${email}) on "${subject || 'General Inquiry'}": "${message.length > 60 ? message.substring(0, 60) + '...' : message}"`,
        type: 'new_lead',
        link: '/admin/dashboard?tab=leads-inbox'
      }).catch(console.error);

      return jsonResponse(newMessage, 201, {
        message: 'Your inquiry has been received! Our concierge team will contact you shortly.'
      });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  if (action === 'newsletter') {
    try {
      const { email } = await req.json();
      if (!email) {
        return errorResponse('Please provide a valid email address.', 400);
      }

      const emailTrim = email.trim().toLowerCase();

      if (!isDatabaseConnected) {
        const exists = memoryNewsletterSubscribers.find(s => s.email === emailTrim);
        if (exists) {
          return errorResponse('This email is already subscribed to our luxury drops!', 400);
        }

        const subscriber = {
          _id: 'mem_' + Date.now() + Math.random().toString(36).substr(2, 5),
          email: emailTrim,
          status: 'subscribed',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        memoryNewsletterSubscribers.push(subscriber);

        notifyAdmins({
          title: 'New Newsletter Subscriber 📧',
          message: `${emailTrim} subscribed to My Cart drop announcements.`,
          type: 'new_subscriber',
          link: '/admin/dashboard?tab=leads-inbox'
        }).catch(console.error);

        return jsonResponse(subscriber, 201, {
          message: 'Successfully subscribed to My Cart drop announcements!'
        });
      }

      const exists = await Newsletter.findOne({ email: emailTrim });
      if (exists) {
        if (exists.status === 'unsubscribed') {
          exists.status = 'subscribed';
          await exists.save();

          notifyAdmins({
            title: 'Newsletter Subscribed (Reactivated) 📧',
            message: `${emailTrim} reactivated their newsletter subscription.`,
            type: 'new_subscriber',
            link: '/admin/dashboard?tab=leads-inbox'
          }).catch(console.error);

          return jsonResponse(exists, 200, {
            message: 'Welcome back! Your subscription has been reactivated successfully.'
          });
        }
        return errorResponse('This email is already subscribed to our luxury drops!', 400);
      }

      const subscriber = await Newsletter.create({
        email: emailTrim
      });

      notifyAdmins({
        title: 'New Newsletter Subscriber 📧',
        message: `${emailTrim} subscribed to My Cart drop announcements.`,
        type: 'new_subscriber',
        link: '/admin/dashboard?tab=leads-inbox'
      }).catch(console.error);

      return jsonResponse(subscriber, 201, {
        message: 'Successfully subscribed to My Cart drop announcements!'
      });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}
