import type { MetadataRoute } from "next";
import { talks } from "@/data/talks";

const BASE = "https://cyklohomeless.cz";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE, changeFrequency: "monthly", priority: 1 },
    { url: `${BASE}/prednasky`, changeFrequency: "monthly", priority: 0.8 },
    ...talks.map((t) => ({ url: `${BASE}/prednasky/${t.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${BASE}/poukaz`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/obchodni-podminky-poukazy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/ochrana-osobnich-udaju`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
