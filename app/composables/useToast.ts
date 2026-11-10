import type { ToastItem, ToastType } from '~/domain/shared.schema';

export function useToast() {
  const toasts = useState<ToastItem[]>('caferaz_toasts', () => []);

  function remove(id: string) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function push(type: ToastType, message: string, duration = 4000) {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    toasts.value = [...toasts.value, { id, type, message }];

    if (import.meta.client && duration > 0) {
      setTimeout(() => {
        remove(id);
      }, duration);
    }
  }

  return {
    toasts,
    remove,
    success: (msg: string) => push('success', msg),
    error: (msg: string) => push('error', msg),
    info: (msg: string) => push('info', msg),
  };
}
