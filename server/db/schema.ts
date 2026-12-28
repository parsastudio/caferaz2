import {
  pgTable,
  pgEnum,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  foreignKey,
  check,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

export const orderStatusEnum = pgEnum('OrderStatus', [
  'unreviewed',
  'pending',
  'completed',
  'cancelled',
]);

export const commentStatusEnum = pgEnum('CommentStatus', [
  'pending',
  'approved',
  'rejected',
  'spam',
]);

export const couponTypeEnum = pgEnum('CouponType', [
  'product_direct',
  'conditional',
  'user_code',
]);

export const couponScopeEnum = pgEnum('CouponScope', [
  'all',
  'espresso',
  'section',
]);

export const discountTypeEnum = pgEnum('DiscountType', [
  'percentage',
  'fixed',
]);

export const sectionArchetypeEnum = pgEnum('SectionArchetype', [
  'custom_blend',
  'standard_sku',
]);

export const orderItemTypeEnum = pgEnum('OrderItemType', [
  'custom_blend',
  'standard_sku',
]);

export const storeSections = pgTable(
  'store_sections',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    archetype: sectionArchetypeEnum('archetype').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    description: text('description').notNull().default(''),
    coverImageUrl: text('cover_image_url'),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('store_sections_active_sort_idx').on(table.isActive, table.sortOrder),
  ],
);

export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    sectionId: text('section_id').references(() => storeSections.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    description: text('description').notNull(),
    stockArabicaGrams: integer('stock_arabica_grams').notNull().default(75000),
    stockRobustaGrams: integer('stock_robusta_grams').notNull().default(75000),
    allowCustomWeight: boolean('allow_custom_weight').notNull().default(true),
    minCustomWeightGrams: integer('min_custom_weight_grams')
      .notNull()
      .default(500),
    maxCustomWeightGrams: integer('max_custom_weight_grams')
      .notNull()
      .default(25000),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('products_section_id_idx').on(table.sectionId),
    check(
      'products_stock_arabica_non_negative',
      sql`${table.stockArabicaGrams} >= 0`,
    ),
    check(
      'products_stock_robusta_non_negative',
      sql`${table.stockRobustaGrams} >= 0`,
    ),
    check(
      'products_custom_weight_range_valid',
      sql`${table.minCustomWeightGrams} >= 100 AND ${table.maxCustomWeightGrams} >= ${table.minCustomWeightGrams}`,
    ),
  ],
);

export const espressoWeightOptions = pgTable(
  'espresso_weight_options',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    weightGrams: integer('weight_grams').notNull(),
    label: text('label').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('espresso_weight_options_prod_sort_idx').on(
      table.productId,
      table.isActive,
      table.deletedAt,
      table.sortOrder,
    ),
    check(
      'espresso_weight_options_range',
      sql`${table.weightGrams} >= 100 AND ${table.weightGrams} <= 50000`,
    ),
  ],
);

export const espressoBlendOptions = pgTable(
  'espresso_blend_options',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    imageUrl: text('image_url'),
    arabicaPct: integer('arabica_pct').notNull(),
    robustaPct: integer('robusta_pct').notNull(),
    caffeine: integer('caffeine').notNull().default(50),
    body: integer('body').notNull().default(50),
    aroma: integer('aroma').notNull().default(50),
    tasteNote: text('taste_note').notNull().default(''),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('espresso_blend_options_prod_sort_idx').on(
      table.productId,
      table.isActive,
      table.deletedAt,
      table.sortOrder,
    ),
    check(
      'espresso_blend_pct_sum_100',
      sql`${table.arabicaPct} >= 0 AND ${table.robustaPct} >= 0 AND ${table.arabicaPct} + ${table.robustaPct} = 100`,
    ),
    check(
      'espresso_blend_scores_range',
      sql`${table.caffeine} BETWEEN 0 AND 100 AND ${table.body} BETWEEN 0 AND 100 AND ${table.aroma} BETWEEN 0 AND 100`,
    ),
  ],
);

export const espressoGrindOptions = pgTable(
  'espresso_grind_options',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('espresso_grind_options_prod_sort_idx').on(
      table.productId,
      table.isActive,
      table.deletedAt,
      table.sortOrder,
    ),
  ],
);

export const pricing = pgTable(
  'pricing',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .unique()
      .references(() => products.id, { onDelete: 'cascade' }),
    pricePerKgArabica: integer('price_per_kg_arabica').notNull(),
    pricePerKgRobusta: integer('price_per_kg_robusta').notNull(),
  },
  (table) => [
    check('pricing_arabica_positive', sql`${table.pricePerKgArabica} > 0`),
    check('pricing_robusta_positive', sql`${table.pricePerKgRobusta} > 0`),
  ],
);

export const catalogItems = pgTable(
  'catalog_items',
  {
    id: text('id').primaryKey(),
    sectionId: text('section_id')
      .notNull()
      .references(() => storeSections.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    description: text('description').notNull().default(''),
    unitLabel: text('unit_label').notNull(),
    price: integer('price').notNull(),
    stockCount: integer('stock_count').notNull().default(0),
    trackStock: boolean('track_stock').notNull().default(true),
    imageUrl: text('image_url'),
    badgeText: text('badge_text'),
    isFeatured: boolean('is_featured').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('catalog_items_section_active_sort_idx').on(
      table.sectionId,
      table.isActive,
      table.deletedAt,
      table.sortOrder,
    ),
    index('catalog_items_featured_idx').on(
      table.isFeatured,
      table.isActive,
      table.deletedAt,
    ),
    check('catalog_items_price_positive', sql`${table.price} > 0`),
    check(
      'catalog_items_stock_non_negative',
      sql`${table.stockCount} >= 0`,
    ),
  ],
);

export const mediaAssets = pgTable('media_assets', {
  id: text('id').primaryKey(),
  filename: text('filename').notNull().unique(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  address: text('address'),
  birthDate: text('birth_date'),
});

export const coupons = pgTable(
  'coupons',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    type: couponTypeEnum('type').notNull(),
    scope: couponScopeEnum('scope').notNull().default('all'),
    discountType: discountTypeEnum('discount_type').notNull(),
    discountValue: integer('discount_value').notNull(),
    productId: text('product_id').references(() => products.id, {
      onDelete: 'cascade',
    }),
    sectionId: text('section_id').references(() => storeSections.id, {
      onDelete: 'set null',
    }),
    minWeightGrams: integer('min_weight_grams'),
    minOrderAmount: integer('min_order_amount'),
    validFrom: timestamp('valid_from', { withTimezone: true }),
    validTo: timestamp('valid_to', { withTimezone: true }),
    maxDiscountAmount: integer('max_discount_amount'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    allowStacking: boolean('allow_stacking').notNull().default(false),
  },
  (table) => [
    index('coupons_product_id_idx').on(table.productId),
    index('coupons_section_id_idx').on(table.sectionId),
    index('coupons_active_deleted_at_idx').on(table.isActive, table.deletedAt),
    check('coupons_discount_value_positive', sql`${table.discountValue} > 0`),
    check(
      'coupons_percentage_max_100',
      sql`${table.discountType} <> 'percentage' OR ${table.discountValue} <= 100`,
    ),
    check(
      'coupons_min_weight_non_negative',
      sql`${table.minWeightGrams} IS NULL OR ${table.minWeightGrams} >= 0`,
    ),
    check(
      'coupons_min_order_amount_non_negative',
      sql`${table.minOrderAmount} IS NULL OR ${table.minOrderAmount} >= 0`,
    ),
  ],
);

export const couponUsages = pgTable(
  'coupon_usages',
  {
    id: text('id').primaryKey(),
    couponId: text('coupon_id')
      .notNull()
      .references(() => coupons.id, { onDelete: 'cascade' }),
    phone: text('phone').notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('coupon_usages_coupon_id_phone_key').on(
      table.couponId,
      table.phone,
    ),
  ],
);

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    couponId: text('coupon_id').references(() => coupons.id, {
      onDelete: 'set null',
    }),
    finalPrice: integer('final_price').notNull(),
    shippingFee: integer('shipping_fee').notNull().default(0),
    destination: text('destination').notNull().default('tehran'),
    paymentMethod: text('payment_method').notNull().default('cod'),
    paymentStatus: text('payment_status').notNull().default('unpaid'),
    idempotencyKey: text('idempotency_key'),
    postalCode: text('postal_code'),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    customerAddress: text('customer_address').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    status: orderStatusEnum('status').notNull().default('unreviewed'),
  },
  (table) => [
    index('orders_user_id_idx').on(table.userId),
    index('orders_coupon_id_idx').on(table.couponId),
    index('orders_customer_phone_idx').on(table.customerPhone),
    index('orders_status_idx').on(table.status),
    index('orders_status_created_at_idx').on(table.status, table.createdAt),
    index('orders_customer_phone_created_at_idx').on(
      table.customerPhone,
      table.createdAt,
    ),
    uniqueIndex('orders_idempotency_key_idx').on(table.idempotencyKey),
    check('orders_final_price_non_negative', sql`${table.finalPrice} >= 0`),
    check('orders_shipping_fee_non_negative', sql`${table.shippingFee} >= 0`),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    itemType: orderItemTypeEnum('item_type').notNull().default('custom_blend'),
    sectionId: text('section_id').references(() => storeSections.id, {
      onDelete: 'set null',
    }),
    productId: text('product_id').references(() => products.id, {
      onDelete: 'restrict',
    }),
    catalogItemId: text('catalog_item_id').references(() => catalogItems.id, {
      onDelete: 'set null',
    }),
    itemTitle: text('item_title').notNull().default(''),
    unitLabel: text('unit_label'),
    weightGrams: integer('weight_grams'),
    quantity: integer('quantity').notNull(),
    blend: text('blend'),
    grind: text('grind'),
    arabicaPctSnapshot: integer('arabica_pct_snapshot'),
    robustaPctSnapshot: integer('robusta_pct_snapshot'),
    unitPrice: integer('unit_price').notNull().default(0),
    lineTotal: integer('line_total').notNull().default(0),
  },
  (table) => [
    index('order_items_order_id_idx').on(table.orderId),
    index('order_items_product_id_idx').on(table.productId),
    index('order_items_catalog_item_id_idx').on(table.catalogItemId),
    index('order_items_section_id_idx').on(table.sectionId),
    check('order_items_quantity_positive', sql`${table.quantity} >= 1`),
    check('order_items_unit_price_non_negative', sql`${table.unitPrice} >= 0`),
    check('order_items_line_total_non_negative', sql`${table.lineTotal} >= 0`),
    check(
      'order_items_custom_blend_valid',
      sql`${table.itemType} <> 'custom_blend' OR (${table.productId} IS NOT NULL AND ${table.weightGrams} IS NOT NULL AND ${table.weightGrams} >= 100 AND ${table.arabicaPctSnapshot} IS NOT NULL AND ${table.robustaPctSnapshot} IS NOT NULL AND ${table.arabicaPctSnapshot} + ${table.robustaPctSnapshot} = 100)`,
    ),
    check(
      'order_items_standard_sku_valid',
      sql`${table.itemType} <> 'standard_sku' OR char_length(${table.itemTitle}) > 0`,
    ),
  ],
);

export const comments = pgTable(
  'comments',
  {
    id: text('id').primaryKey(),
    productId: text('product_id').references(() => products.id, {
      onDelete: 'cascade',
    }),
    userId: text('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    firstName: text('first_name'),
    rating: integer('rating'),
    commentText: text('comment_text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    status: commentStatusEnum('status').notNull().default('pending'),
    parentCommentId: text('parent_comment_id'),
  },
  (table) => [
    index('comments_product_id_idx').on(table.productId),
    index('comments_parent_comment_id_idx').on(table.parentCommentId),
    index('comments_user_id_idx').on(table.userId),
    index('comments_product_status_created_at_idx').on(
      table.productId,
      table.status,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.parentCommentId],
      foreignColumns: [table.id],
      name: 'comments_parent_comment_id_fkey',
    }).onDelete('cascade'),
    check(
      'comments_rating_range',
      sql`${table.rating} IS NULL OR (${table.rating} >= 1 AND ${table.rating} <= 5)`,
    ),
  ],
);

export const options = pgTable('options', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const otpRecords = pgTable(
  'otp_records',
  {
    id: text('id').primaryKey(),
    phone: text('phone').notNull(),
    code: text('code').notNull(),
    ip: text('ip').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    used: boolean('used').notNull().default(false),
    attempts: integer('attempts').notNull().default(0),
  },
  (table) => [
    index('otp_records_phone_idx').on(table.phone),
    index('otp_records_expires_at_idx').on(table.expiresAt),
    index('otp_records_ip_created_at_idx').on(table.ip, table.createdAt),
    index('otp_records_phone_ip_created_at_idx').on(
      table.phone,
      table.ip,
      table.createdAt,
    ),
  ],
);

export const storeSectionsRelations = relations(storeSections, ({ many }) => ({
  products: many(products),
  catalogItems: many(catalogItems),
  coupons: many(coupons),
  orderItems: many(orderItems),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  section: one(storeSections, {
    fields: [products.sectionId],
    references: [storeSections.id],
  }),
  pricing: one(pricing, {
    fields: [products.id],
    references: [pricing.productId],
  }),
  weightOptions: many(espressoWeightOptions),
  blendOptions: many(espressoBlendOptions),
  grindOptions: many(espressoGrindOptions),
  comments: many(comments),
  orderItems: many(orderItems),
  coupons: many(coupons),
}));

export const espressoWeightOptionsRelations = relations(
  espressoWeightOptions,
  ({ one }) => ({
    product: one(products, {
      fields: [espressoWeightOptions.productId],
      references: [products.id],
    }),
  }),
);

export const espressoBlendOptionsRelations = relations(
  espressoBlendOptions,
  ({ one }) => ({
    product: one(products, {
      fields: [espressoBlendOptions.productId],
      references: [products.id],
    }),
  }),
);

export const espressoGrindOptionsRelations = relations(
  espressoGrindOptions,
  ({ one }) => ({
    product: one(products, {
      fields: [espressoGrindOptions.productId],
      references: [products.id],
    }),
  }),
);

export const catalogItemsRelations = relations(
  catalogItems,
  ({ one, many }) => ({
    section: one(storeSections, {
      fields: [catalogItems.sectionId],
      references: [storeSections.id],
    }),
    orderItems: many(orderItems),
  }),
);

export const pricingRelations = relations(pricing, ({ one }) => ({
  product: one(products, {
    fields: [pricing.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  coupon: one(coupons, {
    fields: [orders.couponId],
    references: [coupons.id],
  }),
  orderItems: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  section: one(storeSections, {
    fields: [orderItems.sectionId],
    references: [storeSections.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  catalogItem: one(catalogItems, {
    fields: [orderItems.catalogItemId],
    references: [catalogItems.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  comments: many(comments),
}));

export const couponsRelations = relations(coupons, ({ one, many }) => ({
  product: one(products, {
    fields: [coupons.productId],
    references: [products.id],
  }),
  section: one(storeSections, {
    fields: [coupons.sectionId],
    references: [storeSections.id],
  }),
  orders: many(orders),
  usages: many(couponUsages),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  product: one(products, {
    fields: [comments.productId],
    references: [products.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  parent: one(comments, {
    fields: [comments.parentCommentId],
    references: [comments.id],
    relationName: 'comment_replies',
  }),
  replies: many(comments, { relationName: 'comment_replies' }),
}));
