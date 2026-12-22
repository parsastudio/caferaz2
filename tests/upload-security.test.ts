import { describe, it, expect } from 'vitest';
import { detectImageFormatFromMagicBytes } from '../server/utils/upload';
import {
  isSafeMediaFilename,
  resolveSafeMediaPath,
} from '../server/utils/storage';

describe('upload security', () => {
  it('detects valid JPEG, PNG, and WebP magic bytes', () => {
    const jpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    expect(detectImageFormatFromMagicBytes(jpeg)).toBe('jpeg');

    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(detectImageFormatFromMagicBytes(png)).toBe('png');

    const webp = Buffer.from('RIFFxxxxWEBPVP8 ', 'ascii');
    expect(detectImageFormatFromMagicBytes(webp)).toBe('webp');
  });

  it('rejects SVG, HTML, scripts, and short buffers', () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(detectImageFormatFromMagicBytes(svg)).toBeNull();

    const html = Buffer.from('<!doctype html><script>alert(1)</script>');
    expect(detectImageFormatFromMagicBytes(html)).toBeNull();

    const tiny = Buffer.from([0xff, 0xd8, 0xff]);
    expect(detectImageFormatFromMagicBytes(tiny)).toBeNull();
  });

  it('accepts only UUID .webp filenames and blocks path traversal', () => {
    const valid = '123e4567-e89b-12d3-a456-426614174000.webp';
    expect(isSafeMediaFilename(valid)).toBe(true);
    expect(resolveSafeMediaPath(valid)).not.toBeNull();

    expect(isSafeMediaFilename('../secret.webp')).toBe(false);
    expect(isSafeMediaFilename('..\\secret.webp')).toBe(false);
    expect(isSafeMediaFilename('a/b/123e4567-e89b-12d3-a456-426614174000.webp')).toBe(false);
    expect(isSafeMediaFilename('123e4567-e89b-12d3-a456-426614174000.svg')).toBe(false);
    expect(isSafeMediaFilename('not-a-uuid.webp')).toBe(false);
    expect(resolveSafeMediaPath('../etc/passwd')).toBeNull();
  });
});
