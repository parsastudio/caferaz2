export function useCheckoutState() {
  const checkoutModalOpen = useState<boolean>(
    'caferaz_checkout_modal_open',
    () => false,
  );
  const checkoutSession = useState<CheckoutSessionData | null>(
    'caferaz_checkout_session',
    () => null,
  );
  const draftPacks = useState<CustomizerDraftPack[]>(
    'caferaz_draft_packs',
    () => [],
  );

  return {
    checkoutModalOpen,
    checkoutSession,
    draftPacks,
  };
}
