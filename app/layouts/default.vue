<script setup lang="ts">
const route = useRoute();
const {
  authStatus,
  currentUser,
  isLoggingOut,
  setAuthStatus,
  logoutAdmin,
} = useAuthState();
const {
  siteContent,
  activeSections,
  storeSections,
  featuredItems,
  shippingConfig,
  hydrateFromSiteShell,
} = useSiteData();
const {
  items: cartItems,
  detailedLines,
  priceMetrics,
  totalItemsCount,
  isDrawerOpen,
  hydrateFromStorage,
  updateItemQuantity,
  removeItem,
  addStandardSku,
  openDrawer,
  closeDrawer,
} = useCart();
const { checkoutModalOpen } = useCheckoutState();

if (route.path !== '/' && storeSections.value.length === 0) {
  const { data: shellData } = await useFetch<{
    siteContent: SiteContent;
    authStatus: GlobalStatusBarData;
    activeSections?: StoreSectionDto[];
    shipping?: ShippingConfig;
  }>('/api/site-shell', {
    key: 'caferaz-site-shell',
  });

  if (shellData.value) {
    hydrateFromSiteShell(shellData.value);
    setAuthStatus(shellData.value.authStatus);
  }
}

onMounted(() => {
  hydrateFromStorage();
});

const drawerSuggestions = computed(() => {
  const inCartIds = new Set(
    cartItems.value
      .filter((i): i is CartStandardSkuItem => i.itemType === 'standard_sku')
      .map((i) => i.catalogItemId),
  );
  return featuredItems.value
    .filter((f) => !inCartIds.has(f.id) && (!f.trackStock || f.stockCount > 0))
    .slice(0, 2);
});

function handleIncrementLine(key: string) {
  const line = detailedLines.value.find((l) => l.key === key);
  if (line) updateItemQuantity(key, line.quantity + 1);
}

function handleDecrementLine(key: string) {
  const line = detailedLines.value.find((l) => l.key === key);
  if (line) updateItemQuantity(key, line.quantity - 1);
}

function handleProceedToCheckout() {
  closeDrawer();
  checkoutModalOpen.value = true;
}

async function handleDrawerNavigate(path: string) {
  closeDrawer();
  await navigateTo(path);
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-background text-foreground" dir="rtl">
    <NuxtLoadingIndicator color="#df9a42" :height="3" />

    <AdminStatusBar
      v-if="authStatus.type === 'admin'"
      :month-sales="authStatus.data.monthSales"
      :pending-orders-count="authStatus.data.pendingOrdersCount"
      :pending-comments-count="authStatus.data.pendingCommentsCount"
      :is-logging-out="isLoggingOut"
      @logout="logoutAdmin"
    />

    <AppHeader
      :brand-name="siteContent.layout.brandName"
      :active-sections="activeSections"
      :cart-count="totalItemsCount"
      :current-user="currentUser"
      :current-path="route.path"
      @open-cart="openDrawer"
    />

    <main class="flex-grow">
      <slot />
    </main>

    <AppFooter
      :content="siteContent.layout"
      :active-sections="activeSections"
    />

    <CartDrawer
      :open="isDrawerOpen"
      :lines="detailedLines"
      :price-metrics="priceMetrics"
      :active-sections="activeSections"
      :suggestions="drawerSuggestions"
      :shipping="shippingConfig"
      @close="closeDrawer"
      @increment="handleIncrementLine"
      @decrement="handleDecrementLine"
      @remove="removeItem"
      @checkout="handleProceedToCheckout"
      @add-suggestion="(item) => addStandardSku(item, 1)"
      @navigate="handleDrawerNavigate"
    />

    <CheckoutModal />
    <ToastContainer />
  </div>
</template>
