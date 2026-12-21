import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://calculator.javi.co.in/",
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
