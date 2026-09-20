import jwt from 'jsonwebtoken';
import { connectDB, isDatabaseConnected, memoryUsers } from '@/lib/db';
import User from '@/models/User';
import { NextResponse } from 'next/server';

export async function initAPI() {
  try {
    await connectDB();
  } catch (err) {
    console.warn("Database connection failed during initAPI:", err.message);
  }
}

export async function getAuthenticatedUser(req) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'seepo_jwt_secret');

    // Always check memoryUsers first for env admin accounts (mem_admin_xxx IDs)
    // These exist in memory regardless of DB connection status
    const memUser = memoryUsers.find(u => u._id === decoded.id || u.id === decoded.id);
    if (memUser) {
      return memUser;
    }

    if (!isDatabaseConnected) {
      return null;
    }

    // DB is connected — try to find user in database
    try {
      const user = await User.findById(decoded.id);
      return user || null;
    } catch (dbErr) {
      // DB lookup failed (e.g. invalid cuid format for memory IDs) — already checked memoryUsers above
      console.warn('DB user lookup failed for id:', decoded.id, dbErr.message);
      return null;
    }
  } catch (error) {
    console.error('Auth verification failed:', error.message);
    return null;
  }
}

export function errorResponse(message, status = 500) {
  return NextResponse.json({ success: false, message }, { status });
}

export function jsonResponse(data, status = 200, extra = {}) {
  return NextResponse.json({ success: true, data, ...extra }, { status });
}
