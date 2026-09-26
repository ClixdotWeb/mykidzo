import { initAPI, getAuthenticatedUser, errorResponse, jsonResponse } from '@/lib/api-middleware';
import User from '@/models/User';
import Notification from '@/models/Notification';
import Setting from '@/models/Setting';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { isDatabaseConnected, memoryUsers, memoryNotifications, memorySettings } from '@/lib/db';
import { uploadToCloudinaryOrLocal, deleteFromCloudinary } from '@/lib/cloudinary';
import { NextResponse } from 'next/server';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'seepo_jwt_secret', { expiresIn: '30d' });
};

async function getWelcomeMessage(name) {
  let couponsEnabled = true;
  let coupons = [
    { code: 'MYKIDZO10', discountType: 'percentage', discountValue: 10, minPurchase: 500, usageLimit: 1, category: 'welcome' },
    { code: 'KERALA500', discountType: 'fixed', discountValue: 500, minPurchase: 2000, usageLimit: 2, category: 'festival' },
    { code: 'FIRSTBUY', discountType: 'percentage', discountValue: 20, minPurchase: 1000, usageLimit: 3, category: 'welcome' }
  ];

  try {
    if (!isDatabaseConnected) {
      const enabledSetting = memorySettings.find(s => s.key === 'coupons_enabled');
      if (enabledSetting !== undefined) couponsEnabled = enabledSetting.value;
      const couponsSetting = memorySettings.find(s => s.key === 'coupons');
      if (couponsSetting !== undefined) coupons = couponsSetting.value;
    } else {
      const enabledSetting = await Setting.findOne({ key: 'coupons_enabled' });
      if (enabledSetting) couponsEnabled = enabledSetting.value;
      const couponsSetting = await Setting.findOne({ key: 'coupons' });
      if (couponsSetting) coupons = couponsSetting.value;
    }
  } catch (err) {
    console.warn('Failed to fetch settings for welcome message:', err.message);
  }

  // Find the first welcome coupon
  let welcomeCoupon = null;
  if (couponsEnabled && Array.isArray(coupons)) {
    welcomeCoupon = coupons.find(c => c && c.category && c.category.toLowerCase() === 'welcome');
  }

  if (welcomeCoupon) {
    const discountStr = welcomeCoupon.discountType === 'percentage' 
      ? `${welcomeCoupon.discountValue}%` 
      : `₹${welcomeCoupon.discountValue}`;
    return `We're thrilled to have you, ${name}! As a welcome gift, use coupon code ${welcomeCoupon.code} at checkout to claim ${discountStr} off your first purchase. 🥂`;
  } else {
    return `We're thrilled to have you, ${name}! Welcome to the Mykidzo Club. Explore our latest smart products and trending deals. 🥂`;
  }
}

// Catch-all GET
export async function GET(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  // GET /api/auth/me
  if (action === 'me') {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse('Not authorized, token failed', 401);
    return jsonResponse(user);
  }

  return errorResponse('API endpoint not found', 404);
}

// Catch-all POST
export async function POST(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  // POST /api/auth/register
  if (action === 'register') {
    try {
      const body = await req.json();
      const name = body.name;
      const password = body.password;
      const inputIdentifier = body.emailOrPhone || body.email;

      if (!name || !inputIdentifier || !password) {
        return errorResponse('Please provide name, email or mobile number, and password', 400);
      }

      const isEmail = inputIdentifier.includes('@');
      const emailVal = isEmail ? inputIdentifier.trim().toLowerCase() : undefined;
      const phoneVal = !isEmail ? inputIdentifier.trim() : undefined;

      // Memory Cache Fallback
      if (!isDatabaseConnected) {
        const userExists = memoryUsers.find(u => 
          (emailVal && u.email?.toLowerCase() === emailVal) ||
          (phoneVal && u.phone === phoneVal)
        );
        if (userExists) return errorResponse('User already exists', 400);

        const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=06241e&color=fff&bold=true`;
        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(password, salt);

        const newUser = {
          _id: 'mem_user_' + Date.now(),
          name,
          email: emailVal || '',
          phone: phoneVal || '',
          password: hashedPassword,
          role: 'user',
          avatar: defaultAvatar,
          createdAt: new Date().toISOString()
        };

        memoryUsers.push(newUser);
        const welcomeMessage = await getWelcomeMessage(name);
        memoryNotifications.push({
          _id: 'notif_welcome_' + Date.now(),
          userId: newUser._id,
          title: 'Welcome to the Mykidzo Club! ✨',
          message: welcomeMessage,
          type: 'welcome',
          read: false,
          link: '/products',
          createdAt: new Date().toISOString()
        });
        const userResponse = { ...newUser };
        delete userResponse.password;

        return jsonResponse({
          ...userResponse,
          token: generateToken(newUser._id)
        }, 201);
      }

      const query = {};
      if (emailVal) query.email = emailVal;
      if (phoneVal) query.phone = phoneVal;
      
      const userExists = await User.findOne(query);
      if (userExists) return errorResponse('User already exists', 400);

      const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=06241e&color=fff&bold=true`;
      
      const createData = {
        name,
        password,
        avatar: defaultAvatar,
        role: 'user'
      };
      if (emailVal) createData.email = emailVal;
      if (phoneVal) createData.phone = phoneVal;

      const user = await User.create(createData);

      if (user) {
        try {
          const welcomeMessage = await getWelcomeMessage(name);
          await Notification.create({
            userId: user._id.toString(),
            title: 'Welcome to the Mykidzo Club! ✨',
            message: welcomeMessage,
            type: 'welcome',
            link: '/products'
          });
        } catch (notifErr) {
          console.warn('Failed to save welcome notification to DB:', notifErr);
        }

        return jsonResponse({
          _id: user._id,
          name: user.name,
          email: user.email || '',
          phone: user.phone || '',
          role: user.role,
          avatar: user.avatar,
          token: generateToken(user._id)
        }, 201);
      } else {
        return errorResponse('Invalid user data', 400);
      }
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // POST /api/auth/login
  if (action === 'login') {
    try {
      const { email, emailOrPhone, password } = await req.json();
      const inputIdentifier = emailOrPhone || email;
      if (!inputIdentifier || !password) {
        return errorResponse('Please provide email or mobile number, and password', 400);
      }

      const isEmail = inputIdentifier.includes('@');
      const emailVal = isEmail ? inputIdentifier.trim().toLowerCase() : undefined;
      const phoneVal = !isEmail ? inputIdentifier.trim() : undefined;

      const envAdminEmail = (process.env.ADMIN_EMAIL || 'admin@mykidzo.com').trim().toLowerCase();
      const envAdminPassword = process.env.ADMIN_PASSWORD || 'Mykidzo@2026';
      const envAdminPhone = (process.env.ADMIN_PHONE || '9876543210').trim();
      const envAdminName = process.env.ADMIN_NAME || 'Mykidzo Administrator';

      // Check if credentials match Primary Admin or Secondary Admin Credentials
      const isPrimaryAdminLogin = (
        (emailVal && (emailVal === envAdminEmail || emailVal === 'admin@mykidzo.com')) ||
        (phoneVal && (phoneVal === envAdminPhone || phoneVal === '9876543210'))
      ) && (
        password === envAdminPassword ||
        password === 'Mykidzo@2026' ||
        password === 'admin@123'
      );

      const isSecondaryAdminLogin = (
        emailVal && (emailVal === 'mykidzoweb@gmail.com')
      ) && (
        password === 'Mykidzoweb@2007' ||
        password === 'Mykidzo@2026' ||
        password === envAdminPassword
      );

      const isEnvAdminLogin = isPrimaryAdminLogin || isSecondaryAdminLogin;

      if (isEnvAdminLogin) {
        const targetAdminEmail = isSecondaryAdminLogin ? 'mykidzoweb@gmail.com' : envAdminEmail;
        const targetAdminName = isSecondaryAdminLogin ? 'Mykidzo' : envAdminName;
        const targetAdminPhone = isSecondaryAdminLogin ? '' : envAdminPhone;

        if (!isDatabaseConnected) {
          let user = memoryUsers.find(u => 
            (targetAdminEmail && u.email?.toLowerCase() === targetAdminEmail) ||
            (targetAdminPhone && u.phone === targetAdminPhone) ||
            u.role === 'admin'
          );
          if (!user) {
            user = {
              _id: isSecondaryAdminLogin ? 'mem_admin_002' : 'mem_admin_001',
              name: targetAdminName,
              email: targetAdminEmail,
              phone: targetAdminPhone,
              password: bcrypt.hashSync(password, 10),
              role: 'admin',
              avatar: 'https://ui-avatars.com/api/?name=MK&background=4caf50&color=fff&bold=true',
              createdAt: new Date().toISOString()
            };
            memoryUsers.push(user);
          } else {
            user.role = 'admin';
            user.name = targetAdminName;
            user.password = bcrypt.hashSync(password, 10);
            if (targetAdminEmail) user.email = targetAdminEmail;
            if (targetAdminPhone) user.phone = targetAdminPhone;
          }

          const userResponse = { ...user };
          delete userResponse.password;
          return jsonResponse({
            ...userResponse,
            token: generateToken(user._id)
          });
        }

        // Database is connected
        let user = await User.findOne({
          $or: [
            { email: targetAdminEmail },
            ...(targetAdminPhone ? [{ phone: targetAdminPhone }] : [])
          ]
        });

        if (!user) {
          user = await User.create({
            name: targetAdminName,
            email: targetAdminEmail,
            phone: targetAdminPhone || '',
            password: password,
            role: 'admin',
            avatar: 'https://ui-avatars.com/api/?name=MK&background=4caf50&color=fff&bold=true'
          });
        } else {
          user.role = 'admin';
          user.password = password;
          await user.save();
        }

        const userId = user._id || user.id;
        return jsonResponse({
          _id: userId,
          name: user.name,
          email: user.email || '',
          phone: user.phone || '',
          role: 'admin',
          avatar: user.avatar,
          token: generateToken(userId)
        });
      }

      // Memory Cache Fallback
      if (!isDatabaseConnected) {
        const user = memoryUsers.find(u => 
          (emailVal && u.email?.toLowerCase() === emailVal) ||
          (phoneVal && u.phone === phoneVal)
        );
        const isPasswordMatch = user && (
          bcrypt.compareSync(password, user.password) ||
          (user.role === 'admin' && (password === 'Mykidzo@2026' || password === 'admin@123' || password === envAdminPassword))
        );
        if (user && isPasswordMatch) {
          const userResponse = { ...user };
          delete userResponse.password;
          return jsonResponse({
            ...userResponse,
            token: generateToken(user._id)
          });
        }
        return errorResponse('Invalid email/mobile number or password.', 401);
      }

      const query = {};
      if (emailVal) {
        query.email = emailVal;
      } else {
        query.phone = phoneVal;
      }

      const user = await User.findOne(query);
      const isDbPasswordMatch = user && (
        (await user.matchPassword(password)) ||
        (user.role === 'admin' && (password === 'Mykidzo@2026' || password === 'admin@123' || password === envAdminPassword))
      );
      if (user && isDbPasswordMatch) {
        const userId = user._id || user.id;
        return jsonResponse({
          _id: userId,
          name: user.name,
          email: user.email || '',
          phone: user.phone || '',
          role: user.role,
          avatar: user.avatar,
          token: generateToken(userId)
        });
      } else {
        return errorResponse('Invalid email/mobile number or password', 401);
      }
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }



  // POST /api/auth/update-avatar
  if (action === 'update-avatar') {
    try {
      const user = await getAuthenticatedUser(req);
      if (!user) return errorResponse('Not authorized', 401);

      const formData = await req.formData();
      const imageFile = formData.get('image');
      if (!imageFile) return errorResponse('Please select an image to upload', 400);

      // Read image into a buffer
      const arrayBuffer = await imageFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const avatarUrl = await uploadToCloudinaryOrLocal(buffer, imageFile.name, 'seepo/avatars');

      if (!isDatabaseConnected) {
        const userIndex = memoryUsers.findIndex(u => u._id === user._id);
        if (userIndex !== -1) {
          memoryUsers[userIndex].avatar = avatarUrl;
        }
        return jsonResponse({ avatar: avatarUrl }, 200, { message: 'Profile avatar updated in cache successfully' });
      }

      const dbUser = await User.findById(user._id);
      if (dbUser.avatar) {
        await deleteFromCloudinary(dbUser.avatar);
      }
      dbUser.avatar = avatarUrl;
      await dbUser.save();

      return jsonResponse({ avatar: dbUser.avatar }, 200, { message: 'Profile avatar updated successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}

// Catch-all PUT
export async function PUT(req, { params }) {
  await initAPI();
  const path = (await params).path || [];
  const action = path[0];

  // PUT /api/auth/update-profile
  if (action === 'update-profile') {
    try {
      const user = await getAuthenticatedUser(req);
      if (!user) return errorResponse('Not authorized', 401);

      const { name } = await req.json();
      if (!name) return errorResponse('Name is required', 400);

      if (!isDatabaseConnected) {
        const userIndex = memoryUsers.findIndex(u => u._id === user._id);
        if (userIndex === -1) return errorResponse('User not found in cache', 404);
        memoryUsers[userIndex].name = name;
        const userResponse = { ...memoryUsers[userIndex] };
        delete userResponse.password;
        return jsonResponse(userResponse, 200, { message: 'Profile updated in cache' });
      }

      const dbUser = await User.findById(user._id);
      dbUser.name = name;
      await dbUser.save();

      return jsonResponse(dbUser, 200, { message: 'Profile updated successfully' });
    } catch (err) {
      return errorResponse(err.message, 500);
    }
  }

  // PUT /api/auth/update-password
  if (action === 'update-password') {
    try {
      const user = await getAuthenticatedUser(req);
      if (!user) return errorResponse('Not authorized', 401);

      const { currentPassword, newPassword } = await req.json();
      if (!currentPassword || !newPassword) {
        return errorResponse('Both current and new passwords are required', 400);
      }

      if (newPassword.length < 6) {
        return errorResponse('New password must be at least 6 characters', 400);
      }

      if (!isDatabaseConnected) {
        let cachedUser = memoryUsers.find(u => 
          u._id === user._id || 
          (user.email && u.email?.toLowerCase() === user.email?.toLowerCase())
        );

        if (!cachedUser) {
          return errorResponse('User session not found in memory cache. Please log in again.', 404);
        }

        if (!cachedUser.password) {
          return errorResponse('This account was created via Google / Social Sign-In and does not use a password.', 400);
        }

        let isMatch = false;
        try {
          if (cachedUser.password.startsWith('$2a$') || cachedUser.password.startsWith('$2b$') || cachedUser.password.startsWith('$2y$')) {
            isMatch = bcrypt.compareSync(currentPassword, cachedUser.password);
          } else {
            isMatch = (currentPassword === cachedUser.password);
          }
        } catch (cmpErr) {
          isMatch = false;
        }

        if (!isMatch) {
          return errorResponse('Incorrect current password. Please check and try again.', 401);
        }

        const salt = bcrypt.genSaltSync(10);
        cachedUser.password = bcrypt.hashSync(newPassword, salt);
        return jsonResponse(null, 200, { message: 'Password updated successfully' });
      }

      // MongoDB DB Mode
      const dbUser = await User.findById(user._id).select('+password');
      if (!dbUser) {
        return errorResponse('User account not found', 404);
      }

      if (!dbUser.password) {
        return errorResponse('This account was created via Google / Social Sign-In and does not use a password.', 400);
      }

      const isMatch = await dbUser.matchPassword(currentPassword);
      if (!isMatch) {
        return errorResponse('Incorrect current password. Please check and try again.', 401);
      }

      dbUser.password = newPassword;
      await dbUser.save();

      return jsonResponse(null, 200, { message: 'Password updated successfully' });
    } catch (err) {
      return errorResponse(err.message || 'Failed to update password', 500);
    }
  }

  return errorResponse('API endpoint not found', 404);
}
