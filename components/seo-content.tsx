import { loanFaqs } from "@/lib/seo";

export function SeoContent() {
  return (
    <section className="seo-answers" aria-labelledby="loan-faq-title">
      <div className="seo-answers-heading">
        <span className="eyebrow">CLEAR ANSWERS. INFORMED DECISIONS.</span>
        <h2 id="loan-faq-title">
          Loan eligibility, finance advisory and banking guidance
        </h2>
        <p>
          Plan your borrowing with Javi Finanz Advisors in Borivali West, Mumbai.
          Explore home loan eligibility, personal loans, housing finance and loans
          against property, alongside practical questions about financial advisory,
          insurance planning and monthly affordability. This free calculator uses
          the information and assumptions you enter; lenders determine final
          eligibility, rates, terms and approval.
        </p>
      </div>
      <nav className="seo-section-links" aria-label="Finance planning topics">
        <a href="#finance-advisory">Finance and banking advisory</a>
        <a href="#insurance-planning">Insurance planning</a>
        <a href="#foir-ltv">FOIR and LTV</a>
        <a href="#mumbai-advisor">Mumbai loan advisory</a>
      </nav>
      <div className="seo-answer-grid">
        {loanFaqs.map(({ id, question, answer }) => (
          <article id={id} key={id}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </article>
        ))}
      </div>
      <a className="seo-contact-link" href="https://javi.co.in/contact">
        Discuss your finance and loan advisory requirements with Javi
      </a>
      <nav className="seo-section-links" aria-label="Javi information">
        <a href="https://javi.co.in/about">About Javi</a>
        <a href="https://javi.co.in/privacy-policy">Privacy information</a>
        <a href="https://javi.co.in/terms-of-service">Terms of use</a>
      </nav>
    </section>
  );
}
