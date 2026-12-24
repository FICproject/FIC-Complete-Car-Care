import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Franchise } from '../models/Franchise.js';

const LEGACY_INSECURE_SECRET = 'fic_cccp_super_secret_key_2026';
const ENV_SECRET = (process.env.JWT_SECRET || '').trim();
if (ENV_SECRET === LEGACY_INSECURE_SECRET) {
  console.warn('[SECURITY] Ignoring insecure legacy JWT_SECRET value; using an ephemeral random secret. Please rotate JWT_SECRET in your environment.');
}
export const JWT_SECRET = ENV_SECRET && ENV_SECRET !== LEGACY_INSECURE_SECRET && ENV_SECRET.length >= 24
  ? ENV_SECRET
  : crypto.randomBytes(32).toString('hex');

let offlineStatusResolver = null;
export function registerOfflineStatusResolver(fn) {
  offlineStatusResolver = fn;
}

export async function checkActiveAccountForRealtime(decoded) {
  if (!decoded || !decoded.userId) return false;
  if (mongoose.connection.readyState !== 1) {
    if (decoded.demoUser && typeof offlineStatusResolver === 'function') {
      const live = offlineStatusResolver({
        id: decoded.demoUser._id,
        email: decoded.demoUser.email,
        phone: decoded.demoUser.phone,
      });
      if (!live.isActive || live.accountStatus === 'suspended' || live.accountStatus === 'dismissed') {
        return false;
      }
    }
    return true;
  }
  try {
    const user = await User.findById(decoded.userId).select('isActive accountStatus role franchiseId').lean();
    if (!user || !user.isActive || user.accountStatus === 'suspended' || user.accountStatus === 'dismissed') {
      return false;
    }
    if (user.role === 'franchise_owner' && user.franchiseId) {
      const fr = await Franchise.findById(user.franchiseId).select('kycStatus isActive').lean();
      if (fr && (fr.isActive === false || fr.kycStatus === 'suspended' || fr.kycStatus === 'dismissed' || fr.kycStatus === 'rejected')) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function ok(res, message, data = null, status = 200) {
  return res.status(status).json({ success: true, message, data });
}

export function fail(res, message, status = 400, data = null) {
  return res.status(status).json({ success: false, message, data });
}

export async function verifyJWT(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return fail(res, 'Authentication required', 401);

  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    return fail(res, 'Invalid or expired token', 401);
  }

  try {
    if (mongoose.connection.readyState !== 1) {
      if (decoded.demoUser) {
        if (typeof offlineStatusResolver === 'function') {
          const live = offlineStatusResolver({
            id: decoded.demoUser._id,
            email: decoded.demoUser.email,
            phone: decoded.demoUser.phone,
          });
          if (!live.isActive || live.accountStatus === 'suspended' || live.accountStatus === 'dismissed') {
            const msg =
              live.accountStatus === 'dismissed'
                ? `Your account has been dismissed and portal access has been revoked.${live.statusReason ? ` Reason: ${live.statusReason}` : ''}`
                : `Your account is currently suspended.${live.statusReason ? ` Reason: ${live.statusReason}` : ''}`;
            return fail(res, msg, 403);
          }
        }
        req.user = decoded.demoUser;
        return next();
      }
      return fail(res, 'Database temporarily unavailable. Please retry in a moment.', 503);
    }

    const userPromise = User.findById(decoded.userId).select('-passwordHash -pushTokens -__v').lean();
    const shouldPrefetchFranchise = decoded.role === 'franchise_owner' && Boolean(decoded.franchiseId);
    const [user, prefetchedFr] = shouldPrefetchFranchise
      ? await Promise.all([
          userPromise,
          Franchise.findById(decoded.franchiseId).select('kycStatus isActive').lean(),
        ])
      : [await userPromise, null];

    if (!user || !user.isActive || user.accountStatus === 'suspended' || user.accountStatus === 'dismissed') {
      const msg =
        user?.accountStatus === 'dismissed'
          ? `Your account has been dismissed and portal access has been revoked.${user.statusReason ? ` Reason: ${user.statusReason}` : ''}`
          : user?.accountStatus === 'suspended'
          ? `Your account is currently suspended.${user.statusReason ? ` Reason: ${user.statusReason}` : ''}`
          : 'Account inactive or not found';
      return fail(res, msg, 403);
    }

    if (user.role === 'franchise_owner' && user.franchiseId) {
      const fr =
        shouldPrefetchFranchise && String(user.franchiseId) === String(decoded.franchiseId)
          ? prefetchedFr
          : await Franchise.findById(user.franchiseId).select('kycStatus isActive').lean();
      if (fr && (fr.isActive === false || fr.kycStatus === 'suspended' || fr.kycStatus === 'dismissed' || fr.kycStatus === 'rejected')) {
        const msg =
          fr.kycStatus === 'dismissed' || fr.kycStatus === 'rejected'
            ? 'Your Franchise Owner ID has been dismissed by the Main Admin. You cannot access your account.'
            : 'Your account has been temporarily suspended by the Main Admin. Please contact support.';
        return fail(res, msg, 403);
      }
    }

    req.user = user;
    next();
  } catch (err) {
    console.warn('[Auth] Database lookup error during token check:', err?.message || err);
    return fail(res, 'Database temporarily unavailable. Please retry in a moment.', 503);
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
