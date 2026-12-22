import fs from 'node:fs';
import { mkdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { MEDIA_UPLOAD_FILENAME_REGEX } from '../../app/domain/media.schema';
import { resolveServerConfig } from './env';

export function getUploadBaseDir(): string {
  const { uploadDir } = resolveServerConfig();
  if (uploadDir) {
    return path.resolve(uploadDir);
  }
  return path.resolve(process.cwd(), 'data', 'uploads');
}

export async function ensureUploadDir(): Promise<string> {
  const baseDir = getUploadBaseDir();
  await mkdir(baseDir, { recursive: true });
  return baseDir;
}

export function isSafeMediaFilename(filename: string | undefined | null): boolean {
  if (!filename) return false;
  if (filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
    return false;
  }
  return MEDIA_UPLOAD_FILENAME_REGEX.test(filename);
}

export function resolveSafeMediaPath(filename: string): string | null {
  if (!isSafeMediaFilename(filename)) return null;
  const baseDir = getUploadBaseDir();
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(`${baseDir}${path.sep}`)) {
    return null;
  }
  return resolved;
}

export async function saveMediaBufferAtomic(
  filename: string,
  buffer: Buffer,
): Promise<string> {
  const baseDir = await ensureUploadDir();
  const targetPath = path.resolve(baseDir, filename);
  if (!isSafeMediaFilename(filename) || !targetPath.startsWith(`${baseDir}${path.sep}`)) {
    throw new Error('نام فایل خروجی نامعتبر است.');
  }

  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, buffer, { mode: 0o644 });
  try {
    await rename(tempPath, targetPath);
  } catch (err) {
    await unlink(tempPath).catch(() => undefined);
    throw err;
  }

  return targetPath;
}

export async function statMediaFile(filename: string) {
  const safePath = resolveSafeMediaPath(filename);
  if (!safePath) return null;

  try {
    const fileStat = await stat(safePath);
    if (!fileStat.isFile()) return null;
    return { path: safePath, stat: fileStat };
  } catch {
    return null;
  }
}

export function createMediaReadStream(safePath: string): fs.ReadStream {
  return fs.createReadStream(safePath);
}

export async function deleteMediaFile(filename: string): Promise<void> {
  const safePath = resolveSafeMediaPath(filename);
  if (!safePath) return;

  try {
    await unlink(safePath);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? (err as { code?: string }).code
        : undefined;
    if (code !== 'ENOENT') {
      console.error(`[Media] Failed to delete "${filename}":`, err);
    }
  }
}
