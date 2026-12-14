import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'fic_cccp_super_secret_key_2026';

export function ok(res, message, data = null, status = 200) {
  return res.status(status).json({ success: true, message, data });
}

export function fail(res, message, status = 400, data = null) {
  return res.status(status).json({ success: false, message, data });
}

export async function verifyJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return fail(res, 'Authentication required', 401);

    const decoded = jwt.verify(token, JWT_SECRET);
    if (mongoose.connection.readyState !== 1 && decoded.demoUser) {
      req.user = decoded.demoUser;
      return next();
    }

    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user || !user.isActive) return fail(res, 'Account inactive or not found', 403);

    req.user = user;
    next();
  } catch (err) {
    return fail(res, 'Invalid or expired token', 401);
  }
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return fail(res, 'Forbidden: insufficient role permissions', 403);
    }
    next();
  };
}

export function signToken(user, kycStatus = 'verified', demoUser = null) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      franchiseId: user.franchiseId,
      kycStatus,
      ...(demoUser ? { demoUser } : {}),
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}
