export function useCheckoutState() {
  const checkoutModalOpen = useState<boolean>(
    'caferaz_checkout_modal_open',
    () => false,
  );

  return {
    checkoutModalOpen,
  };
}
