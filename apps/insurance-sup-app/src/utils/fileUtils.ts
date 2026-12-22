import { Share } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';

const MAX_POLICY_DOC_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

export interface PickedPolicyFile {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
}

export function setClipboardString(value: string): void {
  Clipboard.setString(value);
}

export function sanitizeFileName(raw?: string, fallback = 'policy_document.pdf'): string {
  const base = (raw || fallback).trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 120) || fallback;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    output +=
      chars[(n >> 18) & 63] +
      chars[(n >> 12) & 63] +
      chars[(n >> 6) & 63] +
      chars[n & 63];
  }
  if (i < bytes.length) {
    const n = (bytes[i] << 16) | ((i + 1 < bytes.length ? bytes[i + 1] : 0) << 8);
    output += chars[(n >> 18) & 63] + chars[(n >> 12) & 63];
    if (i + 1 < bytes.length) {
      output += chars[(n >> 6) & 63] + '=';
    } else {
      output += '==';
    }
  }
  return output;
}

export async function pickPolicyDocument(): Promise<{
  cancelled?: boolean;
  error?: string;
  file?: PickedPolicyFile;
}> {
  try {
    const picked = await DocumentPicker.pickSingle({
      type: [DocumentPicker.types.pdf, DocumentPicker.types.images],
      copyTo: 'cachesDirectory',
    });
    const mimeRaw = (picked.type || 'application/pdf').toLowerCase();
    const mimeType = mimeRaw === 'image/jpg' ? 'image/jpeg' : mimeRaw;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return { error: 'Please select a PDF, PNG, or JPG file.' };
    }
    const sizeBytes = Number(picked.size || 0);
    if (sizeBytes > MAX_POLICY_DOC_BYTES) {
      return { error: 'File must be 5 MB or smaller.' };
    }
    const uri = picked.fileCopyUri || picked.uri;
    if (!uri) {
      return { error: 'Unable to read the selected file.' };
    }
    const cleanPath = uri.startsWith('file://') ? decodeURIComponent(uri.replace('file://', '')) : uri;
    const base64Data = await RNFS.readFile(cleanPath, 'base64');
    if (!base64Data) {
      return { error: 'Selected file appears to be empty.' };
    }
    return {
      file: {
        fileName: sanitizeFileName(picked.name || 'Policy_Document.pdf'),
        mimeType,
        sizeBytes: sizeBytes || Math.round((base64Data.length * 3) / 4),
        base64Data,
      },
    };
  } catch (err: any) {
    if (DocumentPicker.isCancel(err)) {
      return { cancelled: true };
    }
    return { error: err?.message || 'Unable to pick document.' };
  }
}

export async function saveBase64DocumentToCache(
  fileName: string,
  base64Data: string,
): Promise<string> {
  const safeName = sanitizeFileName(fileName, 'policy.pdf');
  const filePath = `${RNFS.CachesDirectoryPath}/${safeName}`;
  await RNFS.writeFile(filePath, base64Data, 'base64');
  return filePath;
}

export async function shareTextExport(
  fileName: string,
  content: string,
  title: string,
): Promise<{ savedPath?: string }> {
  const safeName = sanitizeFileName(fileName, 'export.txt');
  let savedPath: string | undefined;
  try {
    const targetPath = `${RNFS.CachesDirectoryPath}/${safeName}`;
    await RNFS.writeFile(targetPath, content, 'utf8');
    savedPath = targetPath;
  } catch {
    // Still allow sharing text directly if cache write fails
  }
  await Share.share({
    title,
    message: content,
    ...(savedPath ? { url: `file://${savedPath}` } : {}),
  });
  return { savedPath };
}
