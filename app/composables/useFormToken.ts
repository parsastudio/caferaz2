export function useFormToken(stateKey = 'caferaz_shared_form_token') {
  const tokenState = useState<{ token: string; issuedAt: number }>(
    stateKey,
    () => ({
      token: '',
      issuedAt: 0,
    }),
  );

  function setToken(token: string) {
    tokenState.value = {
      token,
      issuedAt: Date.now(),
    };
  }

  async function ensureFormToken(forceRefresh = false): Promise<string> {
    const now = Date.now();
    const isFresh =
      tokenState.value.token &&
      tokenState.value.issuedAt > 0 &&
      now - tokenState.value.issuedAt < 8 * 60 * 1000;

    if (!forceRefresh && isFresh) {
      return tokenState.value.token;
    }

    try {
      const res = await $fetch<{ token: string }>('/api/auth/form-token');
      setToken(res.token);
      return res.token;
    } catch {
      return '';
    }
  }

  return {
    setToken,
    ensureFormToken,
  };
}
