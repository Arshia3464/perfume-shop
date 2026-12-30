import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: text("role").notNull().default("user"), // "user" | "admin"
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      mode: "date",
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      mode: "date",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

export const product = pgTable(
  "product",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    price: integer("price").notNull(),
    stock: integer("stock").notNull(),
    brand: text("brand").notNull(),
    gender: text("gender").notNull(), // "men" | "women" | "unisex"
    season: text("season"),
    volumeMl: integer("volume_ml"),
    image: text("image"),
    tags: text("tags"),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow(),
  },
  (table) => [
    index("product_gender_idx").on(table.gender),
    index("product_season_idx").on(table.season),
    index("product_created_at_idx").on(table.createdAt),
  ],
);

export const productVariant = pgTable(
  "product_variant",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    label: text("label").notNull(), // e.g., "دکانت ۵ میل", "باتل ۱۰۰ میل"
    volumeMl: integer("volume_ml").notNull(),
    price: integer("price").notNull(),
    stock: integer("stock").notNull().default(0),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("product_variant_product_id_idx").on(table.productId)],
);

export const cartItem = pgTable(
  "cart_item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
  },
  (table) => [
    index("cart_item_user_id_idx").on(table.userId),
    index("cart_item_user_product_idx").on(table.userId, table.productId),
  ],
);

export const wishlistItem = pgTable(
  "wishlist_item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
  },
  (table) => [
    index("wishlist_item_user_id_idx").on(table.userId),
    index("wishlist_item_user_product_idx").on(table.userId, table.productId),
  ],
);

export const coupon = pgTable("coupon", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  discountPercent: integer("discount_percent").notNull(), // 1..90
  maxDiscount: integer("max_discount"), // nullable cap in Toman
  minOrderTotal: integer("min_order_total").notNull().default(0),
  active: boolean("active").notNull().default(true),
  usageLimit: integer("usage_limit"), // nullable = unlimited
  usedCount: integer("used_count").notNull().default(0),
  expiresAt: timestamp("expires_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const order = pgTable(
  "order",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    total: integer("total").notNull(),
    shippingCost: integer("shipping_cost").notNull().default(0),
    discountAmount: integer("discount_amount").notNull().default(0),
    couponCode: text("coupon_code"),
    paymentMethod: text("payment_method").notNull().default("cod"), // "cod" | "zarinpal"
    paymentRef: text("payment_ref"),
    trackingCode: text("tracking_code"),
    status: text("status").notNull().default("processing"), // "pending" | "processing" | "paid" | "shipped" | "delivered" | "cancelled"
    customerName: text("customer_name"),
    customerPhone: text("customer_phone"),
    province: text("province"), // استان
    city: text("city"),
    shippingAddress: text("shipping_address"),
    postalCode: text("postal_code"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
  },
  (table) => [
    index("order_user_id_idx").on(table.userId),
    index("order_created_at_idx").on(table.createdAt),
    index("order_status_idx").on(table.status),
  ],
);

export const orderItem = pgTable(
  "order_item",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    productId: text("product_id"),
    quantity: integer("quantity").notNull(),
    priceAtPurchase: integer("price_at_purchase").notNull(),

    // Real-world historic snapshot text fallbacks
    snapshotName: text("snapshot_name"),
    snapshotBrand: text("snapshot_brand"),
    snapshotImage: text("snapshot_image"),
    snapshotVolumeMl: integer("snapshot_volume_ml"),
  },
  (table) => [index("order_item_order_id_idx").on(table.orderId)],
);

export const sliderItem = pgTable("slider_item", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => product.id, { onDelete: "cascade" }),
  text: text("text"),
  image: text("image"),
  order: integer("order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const newsletterSubscriber = pgTable("newsletter_subscriber", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});
