export function useSiteData() {
  const siteContent = useState<SiteContent>(
    'caferaz_site_content',
    () => DEFAULT_SITE_CONTENT,
  );
  const faqs = useState<FaqItem[]>('caferaz_faqs', () => DEFAULT_FAQS);
  const mainProduct = useState<ProductDto | null>(
    'caferaz_main_product',
    () => null,
  );
  const storeSections = useState<StoreSectionDto[]>(
    'caferaz_store_sections',
    () => [],
  );
  const espressoConfig = useState<EspressoConfigDto | null>(
    'caferaz_espresso_config',
    () => null,
  );
  const featuredItems = useState<CatalogItemDto[]>(
    'caferaz_featured_items',
    () => [],
  );
  const catalogItemsById = useState<Record<string, CatalogItemDto>>(
    'caferaz_catalog_items_map',
    () => ({}),
  );
  const shippingConfig = useState<ShippingConfig>(
    'caferaz_shipping_config',
    () => ({
      freeShippingEnabled: DEFAULT_FREE_SHIPPING_ENABLED,
      freeShippingMinAmount: DEFAULT_FREE_SHIPPING_MIN_AMOUNT,
    }),
  );
  const activeCoupons = useState<PublicCouponDto[]>(
    'caferaz_public_coupons',
    () => [],
  );
  const comments = useState<CommentDto[]>('caferaz_product_comments', () => []);
  const serverTodayStr = useState<string>('caferaz_server_today', () =>
    getTehranTodayString(),
  );

  const activeSections = computed(() =>
    [...storeSections.value]
      .filter((s) => s.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  );

  function registerCatalogItems(items: ReadonlyArray<CatalogItemDto>) {
    if (items.length === 0) return;
    const nextMap = { ...catalogItemsById.value };
    for (const item of items) {
      nextMap[item.id] = item;
    }
    catalogItemsById.value = nextMap;
  }

  function hydrateFromSiteShell(payload: {
    siteContent: SiteContent;
    activeSections?: StoreSectionDto[];
    shipping?: ShippingConfig;
  }) {
    siteContent.value = payload.siteContent;
    if (payload.activeSections) {
      storeSections.value = payload.activeSections;
    }
    if (payload.shipping) {
      shippingConfig.value = payload.shipping;
    }
  }

  function hydrateFromBootstrap(payload: BootstrapPayload) {
    siteContent.value = payload.siteContent;
    faqs.value = payload.faqs;
    mainProduct.value = payload.product;
    activeCoupons.value = payload.activeCoupons;
    comments.value = payload.comments;
    serverTodayStr.value = payload.serverTodayStr;

    if (payload.sections) {
      storeSections.value = payload.sections;
    }
    if (payload.espressoConfig) {
      espressoConfig.value = payload.espressoConfig;
    }
    if (payload.featuredItems) {
      featuredItems.value = payload.featuredItems;
      registerCatalogItems(payload.featuredItems);
    }
    if (payload.shipping) {
      shippingConfig.value = payload.shipping;
    }
  }

  function addOptimisticComment(newComment: CommentDto) {
    if (newComment.parentCommentId) {
      comments.value = insertCommentReply(
        comments.value,
        newComment.parentCommentId,
        newComment,
      );
    } else {
      comments.value = [newComment, ...comments.value];
    }
  }

  function replaceOptimisticComment(tempId: string, savedComment: CommentDto) {
    comments.value = replaceCommentInTree(comments.value, tempId, savedComment);
  }

  function removeOptimisticComment(tempId: string) {
    comments.value = removeCommentFromTree(comments.value, tempId);
  }

  return {
    siteContent,
    faqs,
    mainProduct,
    storeSections,
    activeSections,
    espressoConfig,
    featuredItems,
    catalogItemsById,
    shippingConfig,
    activeCoupons,
    comments,
    serverTodayStr,
    registerCatalogItems,
    hydrateFromSiteShell,
    hydrateFromBootstrap,
    addOptimisticComment,
    replaceOptimisticComment,
    removeOptimisticComment,
  };
}
