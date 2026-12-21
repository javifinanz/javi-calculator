import { CalculatorDashboard } from "@/components/calculator-dashboard";
import { SeoContent } from "@/components/seo-content";
import { loanFaqs, pageDescription, pageTitle, seoKeywords } from "@/lib/seo";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://calculator.javi.co.in/#website",
      name: "Javi Loan Eligibility Calculator",
      url: "https://calculator.javi.co.in/",
      inLanguage: "en-IN",
      publisher: { "@id": "https://javi.co.in/#organization" },
    },
    {
      "@type": "FinancialService",
      "@id": "https://javi.co.in/#organization",
      name: "Javi Finanz Advisors Private Limited",
      url: "https://javi.co.in/",
      logo: "https://javi.co.in/javi-logo.png",
      description:
        "Financial and loan advisory for individuals and businesses, based in Borivali West, Mumbai. Loan decisions and terms are set by lenders.",
      telephone: "+91-9769204548",
      email: "info@javi.co.in",
      address: {
        "@type": "PostalAddress",
        streetAddress:
          "Garden View CHS, 6VJ3+6RF, Chandavarkar Rd, Sundar Nagar, Borivali West",
        addressLocality: "Mumbai",
        addressRegion: "Maharashtra",
        postalCode: "400091",
        addressCountry: "IN",
      },
      areaServed: [
        { "@type": "City", name: "Mumbai" },
        { "@type": "Country", name: "India" },
      ],
    },
    {
      "@type": "WebApplication",
      "@id": "https://calculator.javi.co.in/#calculator",
      name: "Javi Loan Eligibility Calculator",
      url: "https://calculator.javi.co.in/",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      description:
        "An indicative loan eligibility calculator for home, personal, loan against property, education, vehicle and top-up loans. Estimates use user-entered income, existing EMIs, FOIR, interest, tenure and property assumptions and are not a lender approval.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      publisher: { "@id": "https://javi.co.in/#organization" },
    },
    {
      "@type": "WebPage",
      "@id": "https://calculator.javi.co.in/#webpage",
      url: "https://calculator.javi.co.in/",
      name: pageTitle,
      description: pageDescription,
      keywords: seoKeywords.join(", "),
      isPartOf: { "@id": "https://calculator.javi.co.in/#website" },
      publisher: { "@id": "https://javi.co.in/#organization" },
      mainEntity: { "@id": "https://calculator.javi.co.in/#loan-faq" },
      about: { "@id": "https://calculator.javi.co.in/#calculator" },
      inLanguage: "en-IN",
    },
    {
      "@type": "FAQPage",
      "@id": "https://calculator.javi.co.in/#loan-faq",
      isPartOf: { "@id": "https://calculator.javi.co.in/#webpage" },
      mainEntity: loanFaqs.map(({ id, question, answer }) => ({
        "@type": "Question",
        "@id": `https://calculator.javi.co.in/#${id}`,
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <CalculatorDashboard>
        <SeoContent />
      </CalculatorDashboard>
    </>
  );
}
