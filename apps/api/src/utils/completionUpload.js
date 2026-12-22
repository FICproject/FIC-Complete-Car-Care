import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COMPLETIONS_DIR = path.resolve(__dirname, '../../uploads/completions');

const ALLOWED_IMAGE_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function sanitizeCompletionLocation(input) {
  if (!input || typeof input !== 'object') {
    return { latitude: null, longitude: null, address: '', capturedAt: null };
  }
  const rawLat = input.latitude ?? input.lat;
  const rawLng = input.longitude ?? input.lng;
  const latNum = rawLat !== undefined && rawLat !== null && rawLat !== '' ? Number(rawLat) : null;
  const lngNum = rawLng !== undefined && rawLng !== null && rawLng !== '' ? Number(rawLng) : null;

  const validLat = latNum !== null && Number.isFinite(latNum) && latNum >= -90 && latNum <= 90 ? latNum : null;
  const validLng = lngNum !== null && Number.isFinite(lngNum) && lngNum >= -180 && lngNum <= 180 ? lngNum : null;
  const address = typeof input.address === 'string' ? input.address.trim().slice(0, 300) : '';
  const capturedAt = validLat !== null && validLng !== null ? new Date() : null;

  return { latitude: validLat, longitude: validLng, address, capturedAt };
}

function saveBase64Image(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const ext = ALLOWED_IMAGE_EXT[mime];
  if (!ext) return null;

  const base64Body = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null;

  fs.mkdirSync(COMPLETIONS_DIR, { recursive: true });
  const fileName = `completion-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const targetPath = path.resolve(COMPLETIONS_DIR, fileName);
  if (!targetPath.startsWith(COMPLETIONS_DIR + path.sep)) return null;

  fs.writeFileSync(targetPath, buffer);
  return `/uploads/completions/${fileName}`;
}

export function sanitizeCompletionPhoto(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) {
    return saveBase64Image(trimmed) || '';
  }
  if (trimmed.startsWith('/uploads/')) {
    return trimmed.replace(/[\r\n]/g, '').slice(0, 500);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    // Reject invalid URLs or dangerous schemes (javascript:, file:, etc.)
  }
  return '';
}

export function sanitizeCompletionPhotos(input) {
  const arr = Array.isArray(input) ? input : input ? [input] : [];
  const results = [];
  for (const item of arr.slice(0, 6)) {
    const safeUrl = sanitizeCompletionPhoto(typeof item === 'string' ? item : item?.url || item?.uri || item?.dataUrl);
    if (safeUrl) results.push(safeUrl);
  }
  return results;
}
