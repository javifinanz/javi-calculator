import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import { pageDescription, pageTitle, seoKeywords, siteUrl } from "@/lib/seo";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});
const sora = Sora({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: pageTitle,
  description: pageDescription,
  applicationName: "Javi Loan Eligibility Calculator",
  category: "finance",
  authors: [{ name: "Javi Finanz Advisors", url: "https://javi.co.in/" }],
  alternates: {
    canonical: "/",
  },
  keywords: seoKeywords,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "Javi Finanz Advisors",
    title: pageTitle,
    description: pageDescription,
    images: [{ url: "/javi-logo.png", alt: "Javi Finanz Advisors" }],
  },
  twitter: {
    card: "summary",
    title: pageTitle,
    description: pageDescription,
    images: [{ url: "/javi-logo.png", alt: "Javi Finanz Advisors" }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className={`${plusJakarta.variable} ${sora.variable}`}>
        {children}
      </body>
    </html>
  );
}
