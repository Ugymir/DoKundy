import type { MetadataRoute } from "next";

const BASE = "https://cyklohomeless.cz";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE, changeFrequency: "monthly", priority: 1 },
    { url: `${BASE}/prednasky`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/poukaz`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/obchodni-podminky-poukazy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/ochrana-osobnich-udaju`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
