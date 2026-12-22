export function useAdminUpload() {
  const toast = useToast();
  const uploadingKey = ref<string | null>(null);
  const uploadErrors = ref<Record<string, string | null>>({});

  async function uploadImage(
    key: string,
    file: File,
    purpose: MediaPurpose,
  ): Promise<string | null> {
    if (uploadingKey.value) return null;

    uploadErrors.value = { ...uploadErrors.value, [key]: null };

    const allowedTypes = new Set<string>(ALLOWED_IMAGE_MIME_TYPES);
    if (!allowedTypes.has(file.type)) {
      const msg = 'فرمت تصویر نامعتبر است. فقط JPG، PNG یا WebP مجاز است.';
      uploadErrors.value = { ...uploadErrors.value, [key]: msg };
      toast.error(msg);
      return null;
    }

    if (file.size > 5 * 1024 * 1024) {
      const msg = 'حجم تصویر نباید بیشتر از ۵ مگابایت باشد.';
      uploadErrors.value = { ...uploadErrors.value, [key]: msg };
      toast.error(msg);
      return null;
    }

    uploadingKey.value = key;
    try {
      const formData = new FormData();
      formData.append('purpose', purpose);
      formData.append('file', file);

      const res = await $fetch<UploadMediaResult>('/api/admin/uploads', {
        method: 'POST',
        body: formData,
      });

      toast.success('تصویر با موفقیت بهینه‌سازی و بارگذاری شد.');
      return res.asset.url;
    } catch (err) {
      const msg = extractErrorMessage(err, 'خطا در آپلود تصویر.');
      uploadErrors.value = { ...uploadErrors.value, [key]: msg };
      toast.error(msg);
      return null;
    } finally {
      uploadingKey.value = null;
    }
  }

  return {
    uploadingKey,
    uploadErrors,
    uploadImage,
  };
}
