import crypto from 'crypto';
import { User } from '../models/User.js';

export const NOTIFICATION_CATEGORIES = ['alert', 'approval', 'service', 'insurance', 'payout', 'notice'];

export function buildDefaultNotificationPreferences() {
  return {
    pushEnabled: true,
    categories: {
      alert: true,
      approval: true,
      service: true,
      insurance: true,
      payout: true,
      notice: true,
    },
  };
}

export function normalizeNotificationPreferences(raw) {
  const base = buildDefaultNotificationPreferences();
  if (!raw || typeof raw !== 'object') return base;
  if (typeof raw.pushEnabled === 'boolean') {
    base.pushEnabled = raw.pushEnabled;
  }
  if (raw.categories && typeof raw.categories === 'object') {
    for (const key of NOTIFICATION_CATEGORIES) {
      if (typeof raw.categories[key] === 'boolean') {
        base.categories[key] = raw.categories[key];
      }
    }
  }
  return base;
}

let cachedServiceAccount = null;
let cachedAccessToken = null;
let cachedAccessTokenExpiresAt = 0;

function loadServiceAccount() {
  if (cachedServiceAccount) return cachedServiceAccount;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return null;
  try {
    const trimmed = raw.trim();
    const jsonStr = trimmed.startsWith('{')
      ? trimmed
      : Buffer.from(trimmed, 'base64').toString('utf8');
    const parsed = JSON.parse(jsonStr);
    if (!parsed?.project_id || !parsed?.client_email || !parsed?.private_key) {
      return null;
    }
    cachedServiceAccount = {
      ...parsed,
      private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
    };
    return cachedServiceAccount;
  } catch {
    return null;
  }
}

export function isPushConfigured() {
  return Boolean(loadServiceAccount());
}

/**
 * Safely verifies FIREBASE_SERVICE_ACCOUNT_JSON format, Google OAuth2 token
 * minting, and FCM v1 API reachability (validate_only dry run). Never returns secrets.
 */
export async function verifyFcmConnection() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) {
    return {
      configured: false,
      format: 'empty',
      projectId: null,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: 'FIREBASE_SERVICE_ACCOUNT_JSON is not set',
    };
  }
  const trimmed = raw.trim();
  let format = 'unknown';
  let jsonStr = '';
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      configured: false,
      format: 'url',
      projectId: null,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: 'FIREBASE_SERVICE_ACCOUNT_JSON appears to be a URL instead of a Firebase Service Account JSON key (or base64-encoded JSON). Download the private key JSON from Firebase Console -> Project settings -> Service accounts -> Generate new private key.',
    };
  } else if (trimmed.startsWith('{')) {
    format = 'json';
    jsonStr = trimmed;
  } else if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    format = 'quoted_string';
    jsonStr = trimmed.slice(1, -1);
  } else {
    format = 'base64';
    try {
      jsonStr = Buffer.from(trimmed, 'base64').toString('utf8');
    } catch {
      return {
        configured: false,
        format: 'invalid_base64',
        projectId: null,
        oauthTokenValid: false,
        fcmApiReachable: false,
        error: 'FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON or base64-encoded JSON',
      };
    }
  }
  let parsed;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    return {
      configured: false,
      format,
      projectId: null,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: `FIREBASE_SERVICE_ACCOUNT_JSON could not be parsed as JSON (${err?.message || 'syntax error'})`,
    };
  }
  const missingFields = ['project_id', 'client_email', 'private_key'].filter((k) => !parsed?.[k]);
  if (missingFields.length > 0) {
    return {
      configured: false,
      format,
      projectId: parsed?.project_id || null,
      missingFields,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: `FIREBASE_SERVICE_ACCOUNT_JSON is missing required field(s): ${missingFields.join(', ')}`,
    };
  }
  const serviceAccount = loadServiceAccount();
  if (!serviceAccount) {
    return {
      configured: false,
      format,
      projectId: parsed?.project_id || null,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: 'FIREBASE_SERVICE_ACCOUNT_JSON could not be loaded (check wrapping quotes or formatting)',
    };
  }
  const hasPemMarkers =
    serviceAccount.private_key.includes('BEGIN PRIVATE KEY') &&
    serviceAccount.private_key.includes('END PRIVATE KEY');
  if (!hasPemMarkers) {
    return {
      configured: true,
      format,
      projectId: serviceAccount.project_id,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: 'Service account private_key is missing valid PEM markers',
    };
  }
  let accessToken;
  try {
    accessToken = await getFcmAccessToken(serviceAccount);
  } catch (err) {
    return {
      configured: true,
      projectId: serviceAccount.project_id,
      oauthTokenValid: false,
      fcmApiReachable: false,
      error: `Google OAuth2 failed: ${err?.message || 'invalid service account key'}`,
    };
  }
  try {
    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(serviceAccount.project_id)}/messages:send`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        validate_only: true,
        message: {
          topic: 'fic_health_check_dryrun',
          notification: { title: 'Health Check', body: 'Dry run' },
        },
      }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        configured: true,
        projectId: serviceAccount.project_id,
        oauthTokenValid: true,
        fcmApiReachable: false,
        fcmHttpStatus: res.status,
        error: json?.error?.message || `FCM API returned HTTP ${res.status}`,
      };
    }
    return {
      configured: true,
      projectId: serviceAccount.project_id,
      oauthTokenValid: true,
      fcmApiReachable: true,
      fcmHttpStatus: res.status,
      error: null,
    };
  } catch (err) {
    return {
      configured: true,
      projectId: serviceAccount.project_id,
      oauthTokenValid: true,
      fcmApiReachable: false,
      error: `FCM request error: ${err?.message || 'network failure'}`,
    };
  }
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function getFcmAccessToken(serviceAccount) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && nowSec < cachedAccessTokenExpiresAt - 60) {
    return cachedAccessToken;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );

  const unsignedJwt = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = signer
    .sign(serviceAccount.private_key, 'base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const assertion = `${unsignedJwt}.${signature}`;
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  const tokenJson = await tokenRes.json().catch(() => null);
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(tokenJson?.error_description || 'Could not obtain FCM access token');
  }

  cachedAccessToken = tokenJson.access_token;
  cachedAccessTokenExpiresAt = nowSec + Number(tokenJson.expires_in || 3600);
  return cachedAccessToken;
}

function resolveChannel(category, priority) {
  const p = String(priority || '').toLowerCase();
  const c = String(category || '').toLowerCase();
  if (p === 'urgent' || p === 'high' || c === 'alert' || c === 'emergency') {
    return 'fic_urgent_alerts';
  }
  return 'fic_operations';
}

async function sendSingleFcmMessage({ serviceAccount, accessToken, token, title, body, category, priority, isCritical, data }) {
  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(serviceAccount.project_id)}/messages:send`;
  const cleanTitle = String(title || 'FIC Notification').slice(0, 120);
  const cleanBody = String(body || '').slice(0, 400);
  const isUrgent = Boolean(isCritical) || category === 'alert' || priority === 'urgent' || priority === 'high';
  const channelId = resolveChannel(category, isCritical ? 'urgent' : priority);
  const stringData = {
    title: cleanTitle,
    body: cleanBody,
    category: String(category || 'notice'),
    priority: String(isCritical ? 'urgent' : (priority || 'normal')),
    isCritical: isCritical ? 'true' : 'false',
    channelId,
    ...Object.fromEntries(
      Object.entries(data || {}).map(([k, v]) => [String(k), String(v ?? '')]),
    ),
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: {
        token,
        notification: {
          title: cleanTitle,
          body: cleanBody,
        },
        android: {
          priority: 'HIGH',
          ttl: '86400s',
          notification: {
            channel_id: channelId,
            sound: 'default',
            default_sound: true,
            default_vibrate_timings: true,
            notification_priority: isUrgent ? 'PRIORITY_MAX' : 'PRIORITY_HIGH',
            visibility: 'PUBLIC',
          },
        },
        data: stringData,
      },
    }),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const errCode = json?.error?.details?.[0]?.errorCode || json?.error?.status || '';
    const invalidToken =
      errCode === 'UNREGISTERED' ||
      errCode === 'INVALID_ARGUMENT' ||
      res.status === 404;
    return { ok: false, invalidToken, error: json?.error?.message || `FCM ${res.status}` };
  }
  return { ok: true, messageId: json?.name || '' };
}

export async function dispatchPushToUsers({
  users,
  title,
  body,
  category = 'notice',
  subCategory = '',
  priority = 'normal',
  isCritical = false,
  actionPath = '',
  mobileScreen = '',
  eventKey = '',
  entityType = '',
  entityId = '',
  notificationId = '',
}) {
  const serviceAccount = loadServiceAccount();
  if (!serviceAccount) {
    return { configured: false, sent: 0, skipped: 0, failed: 0, reason: 'FIREBASE_SERVICE_ACCOUNT_JSON not set' };
  }

  const safeCategory = NOTIFICATION_CATEGORIES.includes(category) ? category : 'notice';
  const targets = [];
  let skipped = 0;

  for (const user of users || []) {
    const prefs = normalizeNotificationPreferences(user?.notificationPreferences);
    if (!isCritical && (!prefs.pushEnabled || prefs.categories[safeCategory] === false)) {
      skipped += 1;
      continue;
    }
    const tokens = Array.isArray(user?.pushTokens) ? user.pushTokens : [];
    if (tokens.length === 0) {
      skipped += 1;
      continue;
    }
    for (const entry of tokens) {
      if (entry?.token && typeof entry.token === 'string') {
        targets.push({ userId: user._id, token: entry.token });
      }
    }
  }

  if (targets.length === 0) {
    return { configured: true, sent: 0, skipped, failed: 0 };
  }

  let accessToken;
  try {
    accessToken = await getFcmAccessToken(serviceAccount);
  } catch (err) {
    return { configured: true, sent: 0, skipped, failed: targets.length, reason: err.message };
  }

  let sent = 0;
  let failed = 0;
  const staleTokens = [];

  for (const target of targets) {
    try {
      const result = await sendSingleFcmMessage({
        serviceAccount,
        accessToken,
        token: target.token,
        title,
        body,
        category: safeCategory,
        priority,
        isCritical,
        data: {
          notificationId,
          actionPath,
          screen: mobileScreen,
          mobileScreen,
          eventKey,
          subCategory,
          entityType,
          entityId,
        },
      });
      if (result.ok) {
        sent += 1;
      } else {
        failed += 1;
        if (result.invalidToken) staleTokens.push(target);
      }
    } catch {
      failed += 1;
    }
  }

  if (staleTokens.length > 0) {
    for (const stale of staleTokens) {
      await User.updateOne(
        { _id: stale.userId },
        { $pull: { pushTokens: { token: stale.token } } },
      ).catch(() => {});
    }
  }

  return { configured: true, sent, skipped, failed };
}

export async function dispatchPushToTargets({
  userId = null,
  targetRole = 'all_supervisors',
  title,
  body,
  category = 'notice',
  subCategory = '',
  priority = 'normal',
  isCritical = false,
  actionPath = '',
  mobileScreen = '',
  eventKey = '',
  entityType = '',
  entityId = '',
  notificationId = '',
}) {
  let query = {};
  if (userId) {
    query = { _id: userId, isActive: { $ne: false } };
  } else if (targetRole === 'all_supervisors') {
    query = { role: { $in: ['service_sup', 'insurance_sup'] }, isActive: true };
  } else if (targetRole && targetRole !== 'all') {
    query = { role: targetRole, isActive: true };
  } else {
    query = { isActive: true };
  }

  const users = await User.find(query)
    .select('_id role notificationPreferences pushTokens')
    .lean()
    .catch(() => []);

  return dispatchPushToUsers({
    users,
    title,
    body,
    category,
    subCategory,
    priority,
    isCritical,
    actionPath,
    mobileScreen,
    eventKey,
    entityType,
    entityId,
    notificationId,
  });
}
