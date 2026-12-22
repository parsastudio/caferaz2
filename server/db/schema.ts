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

export const discountTypeEnum = pgEnum('DiscountType', [
  'percentage',
  'fixed',
]);

export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    stockGrams: integer('stock_grams').notNull().default(150000),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    check('products_stock_grams_non_negative', sql`${table.stockGrams} >= 0`),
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

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  address: text('address'),
});

export const coupons = pgTable(
  'coupons',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    type: couponTypeEnum('type').notNull(),
    discountType: discountTypeEnum('discount_type').notNull(),
    discountValue: integer('discount_value').notNull(),
    productId: text('product_id').references(() => products.id, {
      onDelete: 'cascade',
    }),
    minWeightGrams: integer('min_weight_grams'),
    validFrom: timestamp('valid_from', { withTimezone: true }),
    validTo: timestamp('valid_to', { withTimezone: true }),
    maxDiscountAmount: integer('max_discount_amount'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    allowStacking: boolean('allow_stacking').notNull().default(false),
  },
  (table) => [
    index('coupons_product_id_idx').on(table.productId),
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
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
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
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    weightGrams: integer('weight_grams').notNull(),
    quantity: integer('quantity').notNull(),
    blend: text('blend').notNull(),
    grind: text('grind').notNull(),
    price: integer('price').notNull(),
  },
  (table) => [
    index('order_items_order_id_idx').on(table.orderId),
    index('order_items_product_id_idx').on(table.productId),
    check('order_items_weight_min_500', sql`${table.weightGrams} >= 500`),
    check('order_items_quantity_positive', sql`${table.quantity} >= 1`),
    check('order_items_price_non_negative', sql`${table.price} >= 0`),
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
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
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
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const otpRecords = pgTable(
  'otp_records',
  {
    id: text('id').primaryKey(),
    phone: text('phone').notNull(),
    code: text('code').notNull(),
    ip: text('ip').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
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

export const productsRelations = relations(products, ({ one, many }) => ({
  pricing: one(pricing, {
    fields: [products.id],
    references: [pricing.productId],
  }),
  comments: many(comments),
  orderItems: many(orderItems),
  coupons: many(coupons),
}));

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
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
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
