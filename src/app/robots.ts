import type { MetadataRoute } from "next";

// Site privé (DESIGN §7) : robots.txt ferme tout, en plus du « noindex » de chaque page.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
