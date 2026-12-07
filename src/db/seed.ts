import { db } from "./index";
import { reservedSlugs, themes } from "./schema";
import { DEFAULT_RESERVED_SLUGS, DEFAULT_THEMES } from "./constants";

async function seed() {
  console.log("Menjalankan seed database Kaitu...");

  for (const slug of DEFAULT_RESERVED_SLUGS) {
    await db
      .insert(reservedSlugs)
      .values({ slug })
      .onConflictDoNothing({ target: reservedSlugs.slug });
  }

  const existingThemes = await db.select().from(themes);
  if (existingThemes.length === 0) {
    for (const theme of DEFAULT_THEMES) {
      await db.insert(themes).values(theme);
    }
  }

  console.log("Seed selesai.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
