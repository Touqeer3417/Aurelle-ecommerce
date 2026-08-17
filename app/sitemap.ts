import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = ["", "/products", "/login", "/signup"].map((path) => ({
    url: `${appUrl}${path}`,
    lastModified: new Date(),
  }));

  try {
    const products = await prisma.product.findMany({
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    });
    const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${appUrl}/product/${p.slug}`,
      lastModified: p.updatedAt,
    }));
    return [...staticRoutes, ...productRoutes];
  } catch {
    // Never fail the build/request because the database is unreachable
    return staticRoutes;
  }
}
