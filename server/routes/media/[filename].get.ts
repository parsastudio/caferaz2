export default defineEventHandler(async (event) => {
  const filename = getRouterParam(event, 'filename');
  if (!filename || !isSafeMediaFilename(filename)) {
    throw createError({
      statusCode: 404,
      statusMessage: 'تصویر مورد نظر یافت نشد.',
    });
  }

  const fileInfo = await statMediaFile(filename);
  if (!fileInfo) {
    throw createError({
      statusCode: 404,
      statusMessage: 'تصویر مورد نظر یافت نشد.',
    });
  }

  const etag = `"${fileInfo.stat.size.toString(16)}-${Math.floor(fileInfo.stat.mtimeMs).toString(16)}"`;
  setHeader(event, 'ETag', etag);
  setHeader(event, 'Content-Type', 'image/webp');
  setHeader(event, 'Content-Length', String(fileInfo.stat.size));
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable');
  setHeader(event, 'X-Content-Type-Options', 'nosniff');
  setHeader(event, 'Content-Security-Policy', "default-src 'none'");

  const ifNoneMatch = getRequestHeader(event, 'if-none-match');
  if (ifNoneMatch === etag) {
    setResponseStatus(event, 304);
    return null;
  }

  return sendStream(event, createMediaReadStream(fileInfo.path));
});
