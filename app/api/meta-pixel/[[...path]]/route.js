export const dynamic = 'force-dynamic';

import { initAPI, getAuthenticatedUser, errorResponse, jsonResponse } from '@/lib/api-middleware';
import Setting from '@/models/Setting';
import Order from '@/models/Order';
import { isDatabaseConnected, memorySettings, memoryOrders, saveMemorySettings } from '@/lib/db';
import crypto from 'crypto';

// In-memory buffer for high performance pixel event logs
let memoryMetaEvents = [];
const MAX_EVENTS_LOG = 500;

// Default Meta Pixel configuration
const defaultPixelSettings = {
  pixelId: '',
  capiToken: '',
  testEventCode: '',
  isActive: true,
  autoTrackPageView: true,
  autoTrackViewContent: true,
  autoTrackAddToCart: true,
  autoTrackInitiateCheckout: true,
  autoTrackPurchase: true,
  autoTrackLead: true,
  autoTrackSearch: true,
  enableCapi: true,
  adSpendEstimates: {} // e.g. { 'summer_sale_2026': 5000 }
};

// Helper to get settings
async function getMetaSettings() {
  try {
    let rawVal = null;
    if (isDatabaseConnected) {
      const settingDoc = await Setting.findOne({ key: 'meta_pixel_settings' });
      if (settingDoc && settingDoc.value) {
        rawVal = settingDoc.value;
      }
    }
    
    // Fallback to memorySettings (loaded from data/custom_settings.json)
    if (!rawVal) {
      const memSetting = memorySettings.find(s => s.key === 'meta_pixel_settings');
      if (memSetting && memSetting.value) {
        rawVal = memSetting.value;
      }
    }

    if (rawVal) {
      if (typeof rawVal === 'string') {
        try {
          rawVal = JSON.parse(rawVal);
        } catch (e) {}
      }
      if (typeof rawVal === 'object' && rawVal !== null) {
        return { ...defaultPixelSettings, ...rawVal };
      }
    }
  } catch (err) {
    console.warn('Error fetching meta pixel settings:', err);
  }
  return { ...defaultPixelSettings };
}

// Helper to get stored event logs
async function getStoredEvents() {
  try {
    if (isDatabaseConnected) {
      const logsDoc = await Setting.findOne({ key: 'meta_pixel_events_log' });
      if (logsDoc && Array.isArray(logsDoc.value)) {
        return logsDoc.value;
      }
    }
  } catch (err) {
    console.warn('Error fetching meta event logs:', err);
  }
  return memoryMetaEvents;
}

// Helper to persist event log.
// The in-memory buffer is empty after every restart/redeploy, so the stored
// log is re-read first; writing the bare buffer would wipe the history.
async function appendEventLog(eventObj) {
  let log = [eventObj];

  try {
    if (isDatabaseConnected) {
      const existing = await getStoredEvents();
      if (Array.isArray(existing) && existing.length > 0) {
        log = [eventObj, ...existing];
      }
    } else {
      log = [eventObj, ...memoryMetaEvents];
    }
  } catch (err) {
    log = [eventObj, ...memoryMetaEvents];
  }

  if (log.length > MAX_EVENTS_LOG) {
    log = log.slice(0, MAX_EVENTS_LOG);
  }

  memoryMetaEvents = log;

  // Persist to database
  try {
    if (isDatabaseConnected) {
      await Setting.findOneAndUpdate(
        { key: 'meta_pixel_events_log' },
        { value: log },
        { upsert: true }
      );
    }
  } catch (err) {
    // Non-blocking
  }
}

// Helper to forward event to Meta Conversions API (CAPI)
async function sendToMetaCAPI(settings, eventPayload) {
  const { pixelId, capiToken, testEventCode } = settings;
  if (!pixelId || !capiToken) return { skipped: true, reason: 'Missing Pixel ID or CAPI Access Token' };

  try {
    const eventName = eventPayload.eventName || 'PageView';
    const eventSourceUrl = eventPayload.userData?.url || 'https://mykidzo.com';

    // Use the browser's own event time when supplied so that the server and
    // browser copies of the same event line up for deduplication.
    const clientTime = Date.parse(eventPayload.timestamp || '');
    const timestamp = Number.isFinite(clientTime)
      ? Math.floor(clientTime / 1000)
      : Math.floor(Date.now() / 1000);

    // Only send match keys we actually have; placeholder values such as
    // 127.0.0.1 lower Meta's event match quality score.
    const user_data = {};

    if (eventPayload.clientIp && eventPayload.clientIp !== '127.0.0.1') {
      user_data.client_ip_address = eventPayload.clientIp;
    }
    if (eventPayload.userData?.userAgent) {
      user_data.client_user_agent = eventPayload.userData.userAgent;
    }

    // Hash user data where applicable for privacy compliance (SHA-256)
    if (eventPayload.userData?.email) {
      user_data.em = [crypto.createHash('sha256').update(eventPayload.userData.email.trim().toLowerCase()).digest('hex')];
    }
    if (eventPayload.userData?.phone) {
      const cleanPhone = eventPayload.userData.phone.replace(/\D/g, '');
      user_data.ph = [crypto.createHash('sha256').update(cleanPhone).digest('hex')];
    }

    // _fbp / _fbc browser cookies are the strongest match keys Meta accepts.
    if (eventPayload.userData?.fbp) {
      user_data.fbp = eventPayload.userData.fbp;
    }
    if (eventPayload.userData?.fbc) {
      user_data.fbc = eventPayload.userData.fbc;
    } else if (eventPayload.adAttribution?.fbclid) {
      const clickTime = Number(eventPayload.adAttribution.fbclidTime) || Date.now();
      user_data.fbc = `fb.1.${clickTime}.${eventPayload.adAttribution.fbclid}`;
    }

    const custom_data = {
      currency: 'INR',
      ...(eventPayload.eventData || {})
    };

    const serverEvent = {
      event_name: eventName,
      event_time: timestamp,
      action_source: 'website',
      event_source_url: eventSourceUrl,
      user_data,
      custom_data
    };

    // Shared with the browser pixel so Meta merges the two copies of this
    // event instead of counting it twice.
    if (eventPayload.eventId) {
      serverEvent.event_id = eventPayload.eventId;
    }

    const capiBody = {
      data: [serverEvent]
    };

    if (testEventCode) {
      capiBody.test_event_code = testEventCode;
    }

    const response = await fetch(`https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${capiToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(capiBody)
    });

    const result = await response.json();
    return result;
  } catch (err) {
    console.error('Meta CAPI Dispatch Error:', err);
    return { error: err.message };
  }
}

// GET handler
export async function GET(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0] || 'config';

  // 1. GET /api/meta-pixel/config
  if (action === 'config') {
    const user = await getAuthenticatedUser(req);
    const settings = await getMetaSettings();

    if (user && user.role === 'admin') {
      // Full config for admin dashboard
      return jsonResponse(settings);
    }

    // Public config (sanitize sensitive tokens)
    return jsonResponse({
      pixelId: settings.pixelId || '',
      isActive: settings.isActive !== false,
      autoTrackPageView: settings.autoTrackPageView !== false,
      autoTrackViewContent: settings.autoTrackViewContent !== false,
      autoTrackAddToCart: settings.autoTrackAddToCart !== false,
      autoTrackInitiateCheckout: settings.autoTrackInitiateCheckout !== false,
      autoTrackPurchase: settings.autoTrackPurchase !== false,
      autoTrackLead: settings.autoTrackLead !== false,
      autoTrackSearch: settings.autoTrackSearch !== false
    });
  }

  // 2. GET /api/meta-pixel/analytics (Admin only)
  if (action === 'analytics') {
    const user = await getAuthenticatedUser(req);
    if (!user || user.role !== 'admin') return errorResponse('Not authorized as admin', 401);

    try {
      const url = new URL(req.url);
      const dateRange = url.searchParams.get('range') || '30D';

      // Date cutoff filter
      const now = new Date();
      let startDate = new Date(0);
      if (dateRange === 'Today') {
        startDate = new Date(now.setHours(0, 0, 0, 0));
      } else if (dateRange === '7D') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (dateRange === '30D') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      // Fetch confirmed orders
      let ordersList = [];
      if (isDatabaseConnected) {
        ordersList = await Order.find({
          status: { $ne: 'Pending Payment' },
          $or: [
            { paymentStatus: { $in: ['Paid', 'Partially Paid'] } },
            { paymentMethod: { $regex: /cod|cash/i } },
            { isPartialCod: true }
          ]
        }).sort({ createdAt: -1 });
      } else {
        ordersList = memoryOrders.filter(o => {
          if (!o || o.status === 'Pending Payment') return false;
          const isCOD = o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'COD' || o.isPartialCod || /cod|cash/i.test(o.paymentMethod || '');
          const isPaid = o.paymentStatus === 'Paid' || o.paymentStatus === 'Partially Paid';
          return isPaid || isCOD;
        });
      }

      // Fetch event logs
      const rawEvents = await getStoredEvents();
      const filteredEvents = rawEvents.filter(e => {
        const d = new Date(e.timestamp || e.createdAt || 0);
        return d >= startDate;
      });

      // Filter orders by date
      const rangeOrders = ordersList.filter(o => {
        if (['ord_1', 'ord_2', 'ord_3'].includes(o._id)) return false;
        const ps = (o.paymentStatus || '').toLowerCase();
        const isCOD = o.paymentMethod === 'Cash on Delivery' || o.isPartialCod;
        if (ps && ps !== 'paid' && ps !== 'partially paid' && !isCOD) return false;
        const oDate = new Date(o.date || o.createdAt || 0);
        return oDate >= startDate;
      });

      // Identify Meta / Ad Attributed Orders
      const metaOrders = [];
      const organicOrders = [];

      rangeOrders.forEach(o => {
        const utm = o.utmData || o.companyDetails?.utmData || o.metaTracking || {};
        const source = (utm.utm_source || '').toLowerCase();
        const campaign = utm.utm_campaign || '';
        const fbclid = utm.fbclid || '';

        const isMetaAd = 
          source.includes('facebook') ||
          source.includes('instagram') ||
          source.includes('meta') ||
          source.includes('fb') ||
          source.includes('ig') ||
          Boolean(fbclid) ||
          Boolean(campaign);

        if (isMetaAd) {
          metaOrders.push({
            ...o,
            attribution: {
              source: utm.utm_source || (fbclid ? 'Meta Ads' : 'Facebook / Instagram'),
              campaign: campaign || 'Direct Ad Click',
              medium: utm.utm_medium || 'paid_social',
              content: utm.utm_content || 'Creative Ad',
              term: utm.utm_term || '',
              fbclid: fbclid || ''
            }
          });
        } else {
          organicOrders.push(o);
        }
      });

      // Metrics calculation
      const totalMetaRevenue = metaOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      const totalMetaOrdersCount = metaOrders.length;
      const totalStoreRevenue = rangeOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      const metaRevenueShare = totalStoreRevenue > 0 ? ((totalMetaRevenue / totalStoreRevenue) * 100).toFixed(1) : 0;
      const metaAOV = totalMetaOrdersCount > 0 ? Math.round(totalMetaRevenue / totalMetaOrdersCount) : 0;

      // Event counts
      const funnelCounts = {
        PageView: 0,
        ViewContent: 0,
        AddToCart: 0,
        InitiateCheckout: 0,
        Purchase: 0,
        Lead: 0,
        Search: 0
      };

      filteredEvents.forEach(e => {
        if (funnelCounts[e.eventName] !== undefined) {
          funnelCounts[e.eventName]++;
        }
      });

      // Real counts only (no synthesized numbers); purchases also counted from attributed orders
      funnelCounts.Purchase = Math.max(funnelCounts.Purchase, metaOrders.length);

      // Conversion Rate % (Visits to Purchase)
      const conversionRate = funnelCounts.PageView > 0
        ? ((funnelCounts.Purchase / funnelCounts.PageView) * 100).toFixed(2)
        : '0.00';

      // Campaign Breakdown
      const campaignMap = {};
      metaOrders.forEach(o => {
        const camp = o.attribution?.campaign || 'General Meta Ad';
        if (!campaignMap[camp]) {
          campaignMap[camp] = {
            campaign: camp,
            source: o.attribution?.source || 'Facebook / Instagram',
            orders: 0,
            revenue: 0,
            adContent: o.attribution?.content || 'Standard Ad',
            itemsSold: 0
          };
        }
        campaignMap[camp].orders += 1;
        campaignMap[camp].revenue += (Number(o.total) || 0);
        
        const items = Array.isArray(o.itemsList) ? o.itemsList : [];
        campaignMap[camp].itemsSold += items.reduce((s, i) => s + (Number(i.qty) || 1), 0);
      });

      const campaignBreakdown = Object.values(campaignMap).sort((a, b) => b.revenue - a.revenue);

      // Estimated ROAS calculation (Return on Ad Spend)
      const settings = await getMetaSettings();
      const adSpendEstimates = settings.adSpendEstimates || {};
      let totalEstimatedSpend = 0;
      campaignBreakdown.forEach(c => {
        const spend = Number(adSpendEstimates[c.campaign]) || 0; // only admin-entered spend, never guessed
        totalEstimatedSpend += spend;
        c.estimatedSpend = spend;
        c.roas = spend > 0 ? (c.revenue / spend).toFixed(2) : 'N/A';
      });

      const blendedROAS = totalEstimatedSpend > 0
        ? (totalMetaRevenue / totalEstimatedSpend).toFixed(2)
        : '0.00';

      return jsonResponse({
        success: true,
        summary: {
          totalMetaRevenue,
          totalMetaOrdersCount,
          totalStoreRevenue,
          metaRevenueShare,
          metaAOV,
          conversionRate,
          totalEstimatedSpend,
          blendedROAS,
          dateRange
        },
        funnel: funnelCounts,
        campaigns: campaignBreakdown,
        metaOrders: metaOrders.slice(0, 50),
        recentEvents: filteredEvents.slice(0, 100),
        settings: {
          pixelId: settings.pixelId || '',
          isActive: settings.isActive !== false,
          enableCapi: settings.enableCapi !== false,
          hasCapiToken: Boolean(settings.capiToken)
        }
      });
    } catch (err) {
      console.error('Analytics Fetch Error:', err);
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API action not found', 404);
}

function extractNumericPixelId(input) {
  if (!input) return '';
  const clean = input.trim();
  if (/^\d{10,25}$/.test(clean)) return clean;
  const match = clean.match(/fbq\s*\(\s*['"]init['"]\s*,\s*['"](\d+)['"]/i) ||
                clean.match(/id=(\d+)/i) ||
                clean.match(/['"]([0-9]{12,20})['"]/);
  return match ? match[1] : clean;
}

// POST handler
export async function POST(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0] || 'events';

  // 1. POST /api/meta-pixel/config (Admin save configuration)
  if (action === 'config') {
    const user = await getAuthenticatedUser(req);
    if (!user || user.role !== 'admin') return errorResponse('Not authorized as admin', 401);

    try {
      const body = await req.json();
      const existing = await getMetaSettings();

      let cleanPixelId = (body.pixelId !== undefined ? body.pixelId : existing.pixelId || '').trim();
      cleanPixelId = extractNumericPixelId(cleanPixelId);

      const updatedSettings = {
        ...existing,
        pixelId: cleanPixelId,
        customScript: body.customScript !== undefined ? body.customScript : (existing.customScript || ''),
        capiToken: (body.capiToken !== undefined ? body.capiToken : existing.capiToken || '').trim(),
        testEventCode: (body.testEventCode !== undefined ? body.testEventCode : existing.testEventCode || '').trim(),
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
        autoTrackPageView: body.autoTrackPageView !== undefined ? Boolean(body.autoTrackPageView) : existing.autoTrackPageView,
        autoTrackViewContent: body.autoTrackViewContent !== undefined ? Boolean(body.autoTrackViewContent) : existing.autoTrackViewContent,
        autoTrackAddToCart: body.autoTrackAddToCart !== undefined ? Boolean(body.autoTrackAddToCart) : existing.autoTrackAddToCart,
        autoTrackInitiateCheckout: body.autoTrackInitiateCheckout !== undefined ? Boolean(body.autoTrackInitiateCheckout) : existing.autoTrackInitiateCheckout,
        autoTrackPurchase: body.autoTrackPurchase !== undefined ? Boolean(body.autoTrackPurchase) : existing.autoTrackPurchase,
        autoTrackLead: body.autoTrackLead !== undefined ? Boolean(body.autoTrackLead) : existing.autoTrackLead,
        autoTrackSearch: body.autoTrackSearch !== undefined ? Boolean(body.autoTrackSearch) : existing.autoTrackSearch,
        enableCapi: body.enableCapi !== undefined ? Boolean(body.enableCapi) : existing.enableCapi,
        adSpendEstimates: body.adSpendEstimates || existing.adSpendEstimates || {}
      };

      if (isDatabaseConnected) {
        try {
          await Setting.findOneAndUpdate(
            { key: 'meta_pixel_settings' },
            { value: updatedSettings },
            { upsert: true }
          );
        } catch (dbErr) {
          console.warn('Database setting save failed, saving to file cache:', dbErr);
        }
      }
      
      // Always persist to memory & data/custom_settings.json
      const memIdx = memorySettings.findIndex(s => s.key === 'meta_pixel_settings');
      if (memIdx >= 0) {
        memorySettings[memIdx].value = updatedSettings;
      } else {
        memorySettings.push({ key: 'meta_pixel_settings', value: updatedSettings });
      }
      saveMemorySettings();

      return jsonResponse({
        success: true,
        message: 'Meta Pixel & Conversions API settings updated successfully!',
        settings: updatedSettings,
        data: updatedSettings
      });
    } catch (err) {
      console.error('Update Meta Settings Error:', err);
      return errorResponse(err.message, 500);
    }
  }

  // 2. POST /api/meta-pixel/events (Log event & forward to CAPI)
  if (action === 'events') {
    try {
      const payload = await req.json();
      if (!payload || !payload.eventName) {
        return errorResponse('Event name is required', 400);
      }

      const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1';
      const eventLogEntry = {
        _id: 'ev_' + Date.now() + Math.random().toString(36).substr(2, 6),
        eventId: payload.eventId || '',
        eventName: payload.eventName,
        eventData: payload.eventData || {},
        userData: payload.userData || {},
        adAttribution: payload.adAttribution || {},
        clientIp,
        timestamp: payload.timestamp || new Date().toISOString()
      };

      // Append to live log
      await appendEventLog(eventLogEntry);

      // Forward to Meta Conversions API if configured and enabled
      const settings = await getMetaSettings();
      if (settings.isActive && settings.enableCapi && settings.capiToken && settings.pixelId) {
        sendToMetaCAPI(settings, { ...payload, clientIp }).catch(() => {});
      }

      return jsonResponse({ success: true, loggedEventId: eventLogEntry._id });
    } catch (err) {
      return jsonResponse({ success: false, message: err.message }, 200);
    }
  }

  // 3. POST /api/meta-pixel/test-event (Diagnostic ping)
  if (action === 'test-event') {
    const user = await getAuthenticatedUser(req);
    if (!user || user.role !== 'admin') return errorResponse('Not authorized as admin', 401);

    try {
      const settings = await getMetaSettings();
      if (!settings.pixelId) {
        return errorResponse('Please enter a valid Meta Pixel ID before testing.', 400);
      }

      const testPayload = {
        eventName: 'TestEvent',
        eventData: {
          value: 999,
          currency: 'INR',
          test_description: 'My Cart Meta Pixel Live Diagnostic Ping'
        },
        userData: {
          url: 'https://mykidzo.com/admin/dashboard?tab=meta-ads'
        }
      };

      let capiResult = null;
      if (settings.capiToken) {
        capiResult = await sendToMetaCAPI(settings, testPayload);
      }

      await appendEventLog({
        _id: 'test_' + Date.now(),
        eventName: 'TestEvent',
        eventData: { value: 999, note: 'Diagnostics Ping from Admin Panel' },
        userData: { url: 'https://mykidzo.com/admin/dashboard' },
        adAttribution: { utm_source: 'admin_test' },
        timestamp: new Date().toISOString()
      });

      return jsonResponse({
        success: true,
        message: 'Test event generated and logged successfully!',
        capiResponse: capiResult
      });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API action not found', 404);
}
