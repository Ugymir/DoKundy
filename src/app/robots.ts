import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/poukaz/objednavka/"] },
    sitemap: "https://cyklohomeless.cz/sitemap.xml",
  };
}
