import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: "https://calculator.javi.co.in/sitemap.xml",
    host: "https://calculator.javi.co.in",
  };
}
