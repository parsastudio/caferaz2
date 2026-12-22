export default defineEventHandler(async (event): Promise<UploadMediaResult> => {
  await requireAdminAuth(event);

  enforceRateLimit(event, {
    prefix: 'admin_upload',
    maxAttempts: 30,
    windowMs: 10 * 60 * 1000,
    message:
      'تعداد درخواست‌های آپلود تصویر بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
  });

  const { maxUploadMb } = resolveServerConfig();
  const maxBytes = maxUploadMb * 1024 * 1024;

  const contentLengthHeader = getRequestHeader(event, 'content-length');
  if (contentLengthHeader) {
    const contentLength = parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength > maxBytes + 256 * 1024) {
      throw createError({
        statusCode: 413,
        statusMessage: `حجم تصویر بیش از حد مجاز است (حداکثر ${toPersianDigits(maxUploadMb)} مگابایت).`,
      });
    }
  }

  const parts = await readMultipartFormData(event);
  if (!parts || parts.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'هیچ فایلی برای آپلود ارسال نشده است.',
    });
  }

  const filePart = parts.find((p) => p.name === 'file');
  if (!filePart || !filePart.data || filePart.data.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'لطفاً یک فایل تصویر معتبر انتخاب کنید.',
    });
  }

  if (filePart.data.length > maxBytes) {
    throw createError({
      statusCode: 413,
      statusMessage: `حجم تصویر بیش از حد مجاز است (حداکثر ${toPersianDigits(maxUploadMb)} مگابایت).`,
    });
  }

  const purposePart = parts.find((p) => p.name === 'purpose');
  const rawPurpose = purposePart?.data
    ? purposePart.data.toString('utf-8').trim()
    : 'catalog_item';
  const parsedPurpose = MediaPurposeSchema.safeParse(rawPurpose);
  const purpose = parsedPurpose.success ? parsedPurpose.data : 'catalog_item';

  const stored = await processAndStoreUploadedImage(filePart.data, purpose);

  try {
    const [inserted] = await db
      .insert(mediaAssets)
      .values({
        id: generateId('med'),
        filename: stored.filename,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        width: stored.width,
        height: stored.height,
      })
      .returning();

    if (!inserted) {
      throw new Error('Media insert returned empty result.');
    }

    return {
      success: true,
      asset: toMediaAssetDto(inserted),
    };
  } catch (err) {
    await deleteMediaFile(stored.filename);
    console.error('[Media] Failed to persist media record:', err);
    throw createError({
      statusCode: 500,
      statusMessage: 'خطا در ذخیره اطلاعات تصویر در پایگاه داده.',
    });
  }
});
