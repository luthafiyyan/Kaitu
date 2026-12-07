import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  pgEnum,
  index,
  date,
  primaryKey,
} from "drizzle-orm/pg-core";

export const linkTypeEnum = pgEnum("link_type", ["page_link", "short_link"]);
export const reportLinkTypeEnum = pgEnum("report_link_type", [
  "page_link",
  "short_link",
  "page",
]);

export interface ThemeConfig {
  background: string;
  surface: string;
  text: string;
  muted: string;
  buttonBg: string;
  buttonText: string;
  featuredBg: string;
  featuredText: string;
  borderColor: string;
  radius: string;
  font: string;
}

export interface SocialLinks {
  instagram?: string;
  video?: string;
  email?: string;
  website?: string;
}

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  username: text("username").unique(),
  avatarUrl: text("avatar_url"),
  bio: text("bio").notNull().default(""),
  plan: text("plan").notNull().default("free"),
  hideBranding: boolean("hide_branding").notNull().default(false),
  socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const themes = pgTable("themes", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  config: jsonb("config").$type<ThemeConfig>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pages = pgTable("pages", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull().default(""),
  themeId: uuid("theme_id").references(() => themes.id, { onDelete: "set null" }),
  customCss: jsonb("custom_css").$type<Partial<ThemeConfig>>().notNull().default({}),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pageLinks = pgTable(
  "page_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pageId: uuid("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url").notNull(),
    icon: text("icon"),
    position: integer("position").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("page_links_page_pos_idx").on(table.pageId, table.position)]
);

export const shortLinks = pgTable(
  "short_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    targetUrl: text("target_url").notNull(),
    passwordHash: text("password_hash"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("short_links_slug_idx").on(table.slug)]
);

export const clicks = pgTable(
  "clicks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    linkType: linkTypeEnum("link_type").notNull(),
    linkId: uuid("link_id").notNull(),
    ipHash: text("ip_hash").notNull(),
    country: text("country").notNull().default("Lainnya"),
    city: text("city").notNull().default(""),
    device: text("device").notNull().default("desktop"),
    browser: text("browser").notNull().default("Lainnya"),
    os: text("os").notNull().default("Lainnya"),
    referrer: text("referrer").notNull().default("Langsung"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("clicks_link_created_idx").on(table.linkId, table.createdAt)]
);

export const dailyStats = pgTable(
  "daily_stats",
  {
    linkType: linkTypeEnum("link_type").notNull(),
    linkId: uuid("link_id").notNull(),
    date: date("date").notNull(),
    clicks: integer("clicks").notNull().default(0),
    uniqueVisitors: integer("unique_visitors").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.linkType, table.linkId, table.date] })]
);

export const reservedSlugs = pgTable("reserved_slugs", {
  slug: text("slug").primaryKey(),
});

export const reports = pgTable("reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  linkType: reportLinkTypeEnum("link_type").notNull(),
  linkId: uuid("link_id"),
  slug: text("slug"),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
