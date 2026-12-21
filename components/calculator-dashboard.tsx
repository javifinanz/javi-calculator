"use client";
import Image from "next/image";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import emailjs from "@emailjs/browser";
import type {
  LoanAssumptions,
  LoanProductId,
  LoanSettings,
  ValuationRule,
} from "@/types/calculator";
import {
  createApplicant,
  createLoanAssumptions,
  DEFAULT_SETTINGS,
  LOAN_PRODUCTS,
} from "@/constants/calculator";
import {
  calculateEligibility,
  compactCurrency,
  currency,
  getLoanAgeEligibility,
} from "@/lib/calculations/loan";
import { Modal } from "./modal";
import { ApplicantCard } from "./applicant-card";
import { ContributionChart, IncomeChart, RepaymentChart } from "./charts";
import { Field, Icon, NumberInput, RangeControl, SectionHeading } from "./ui";

export function CalculatorDashboard({ children }: { children: ReactNode }) {
  const [applicants, setApplicants] = useState(() => [
    createApplicant("main", true),
  ]);
  const [propertySettings, setPropertySettings] = useState<
    Pick<LoanSettings, "agreement" | "market" | "bank" | "valuationRule">
  >({
    agreement: DEFAULT_SETTINGS.agreement,
    market: DEFAULT_SETTINGS.market,
    bank: DEFAULT_SETTINGS.bank,
    valuationRule: DEFAULT_SETTINGS.valuationRule,
  });
  const [selectedProduct, setSelectedProduct] =
    useState<LoanProductId>("home-loan");
  const [loanAssumptions, setLoanAssumptions] = useState(createLoanAssumptions);
  const [sample, setSample] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [printEmailOpen, setPrintEmailOpen] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [activeSection, setActiveSection] = useState("main");
  const ageEligibility = useMemo(
    () => getLoanAgeEligibility(applicants),
    [applicants],
  );
  const ageMaxTenure = ageEligibility.maxTenureYears ?? 30;
  const product =
    LOAN_PRODUCTS.find((item) => item.id === selectedProduct) ??
    LOAN_PRODUCTS[0];
  const selectedAssumptions = loanAssumptions[selectedProduct];
  const propertySecured =
    selectedProduct === "home-loan" ||
    selectedProduct === "lap" ||
    selectedProduct === "top-up-loan";
  const settings = useMemo<LoanSettings>(
    () => ({
      ...propertySettings,
      ...selectedAssumptions,
      tenureYears: Math.min(selectedAssumptions.tenureYears, ageMaxTenure),
    }),
    [propertySettings, selectedAssumptions, ageMaxTenure],
  );
  const result = useMemo(
    () =>
      calculateEligibility(applicants, settings, {
        propertySecured,
        ageEligible: ageEligibility.eligible,
        maxTenureYears: ageMaxTenure,
        ineligibilityReason: ageEligibility.message,
      }),
    [
      applicants,
      settings,
      propertySecured,
      ageEligibility.eligible,
      ageEligibility.message,
      ageMaxTenure,
    ],
  );
  useEffect(() => {
    const sectionIds = ["applicants", "parameters", "property", "breakdown"];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    const updateActiveSection = () => {
      const current = [...sections]
        .reverse()
        .find(
          (section) =>
            section.getBoundingClientRect().top <= window.innerHeight * 0.3,
        );
      setActiveSection(current?.id ?? "main");
    };
    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveSection);
  }, []);
  const changeSetting = (patch: Partial<LoanAssumptions>) => {
    setSample(false);
    setLoanAssumptions((previous) => ({
      ...previous,
      [selectedProduct]: { ...previous[selectedProduct], ...patch },
    }));
  };
  const changePropertySetting = (
    patch: Partial<
      Pick<LoanSettings, "agreement" | "market" | "bank" | "valuationRule">
    >,
  ) => {
    setSample(false);
    setPropertySettings((previous) => ({ ...previous, ...patch }));
  };
  const sendEmailAndPrint = async () => {
    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
    const mainApplicant = applicants[0];
    const contactEmail = mainApplicant?.contactEmail.trim() ?? "";
    const contactPhone = mainApplicant?.contactPhone.trim() ?? "";
    const phoneDigits = contactPhone.replace(/\D/g, "");
    if (!serviceId || !templateId || !publicKey) {
      setEmailError(
        "Email sending is not configured yet. Please contact Javi Finanz Advisors; the summary has not been printed.",
      );
      return;
    }
    if (!emailConsent) return;
    if (
      !mainApplicant?.name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15
    ) {
      setEmailError(
        "Enter the main applicant’s name, a valid contact email, and a phone number with 7–15 digits before sending.",
      );
      return;
    }
    setEmailSending(true);
    setEmailError("");
    try {
      const applicantsForEmail = applicants
        .map((applicant, index) => {
          const existingLoans = applicant.loans.length
            ? applicant.loans
                .map(
                  (loan) => `${loan.type}: ${currency(loan.emi)} monthly EMI`,
                )
                .join("\n")
            : "No existing loan EMIs entered";
          return [
            `${index === 0 ? "Main applicant" : `Co-applicant ${index}`}`,
            `Name: ${applicant.name || "Not provided"}`,
            `Date of birth: ${applicant.dob}`,
            `CIBIL score: ${applicant.cibil || "Not provided"}`,
            "Existing loan EMIs:",
            existingLoans,
          ].join("\n");
        })
        .join("\n\n");
      const response = await emailjs.send(
        serviceId,
        templateId,
        {
          loan_type: product.label,
          contact_name: mainApplicant.name,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          estimated_loan_amount: currency(result.principal),
          estimated_monthly_emi: currency(result.emi),
          interest_rate: `${settings.interestRate}%`,
          tenure_years: String(result.tenureYears),
          existing_emi_total: currency(result.totals.obligations),
          applicants: applicantsForEmail,
          sent_at: new Date().toLocaleString("en-IN"),
        },
        { publicKey },
      );
      if (response.status !== 200) {
        setEmailError(
          `The email service returned status ${response.status}. The summary was not printed; please try again.`,
        );
        return;
      }
      setPrintEmailOpen(false);
      setEmailConsent(false);
      window.setTimeout(() => window.print(), 200);
    } catch (error) {
      const emailServiceError =
        typeof error === "object" &&
        error !== null &&
        "text" in error &&
        typeof error.text === "string"
          ? error.text
          : "";
      setEmailError(
        emailServiceError
          ? `EmailJS could not send the email: ${emailServiceError} The summary was not printed.`
          : "The email could not be sent. The summary was not printed; check the email service settings and try again.",
      );
    } finally {
      setEmailSending(false);
    }
  };
  const reset = () => {
    setApplicants([createApplicant("main")]);
    setPropertySettings({
      agreement: 0,
      market: 0,
      bank: 0,
      valuationRule: DEFAULT_SETTINGS.valuationRule,
    });
    setLoanAssumptions(createLoanAssumptions());
    setSelectedProduct("home-loan");
    setSample(false);
    setResetOpen(false);
  };
  const [showMethod, setShowMethod] = useState(false);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to calculator
      </a>
      <aside className="sidebar">
        <a
          className="brand"
          href="#main"
          aria-label="Javi Finanz Advisors calculator"
        >
          <span className="brand-logo">
            <Image
              src="/javi-logo.png"
              width={493}
              height={519}
              alt="Javi"
              priority
            />
          </span>
          <span className="brand-name">
            Finanz Advisors
            <small>
              PRIVATE LIMITED <b>/</b> MUMBAI
            </small>
          </span>
        </a>
        <span className="nav-caption">YOUR FINANCIAL TOOLKIT</span>
        <nav aria-label="Calculator navigation">
          <a
            className={`nav-item ${activeSection === "main" ? "active" : ""}`}
            href="#main"
            aria-label="Loan eligibility"
            aria-current={activeSection === "main" ? "location" : undefined}
          >
            <Icon name="grid" />
            <span>Loan eligibility</span>
            {activeSection === "main" && <span className="nav-active-dot" />}
          </a>
          <a
            className={`nav-item ${activeSection === "applicants" ? "active" : ""}`}
            href="#applicants"
            aria-label="Applicant profiles"
            aria-current={
              activeSection === "applicants" ? "location" : undefined
            }
          >
            <Icon name="users" />
            <span>Applicant profiles</span>
            {activeSection === "applicants" && (
              <span className="nav-active-dot" />
            )}
          </a>
          <a
            className={`nav-item ${activeSection === "parameters" ? "active" : ""}`}
            href="#parameters"
            aria-label="Loan preferences"
            aria-current={
              activeSection === "parameters" ? "location" : undefined
            }
          >
            <Icon name="sliders" />
            <span>Loan preferences</span>
            {activeSection === "parameters" && (
              <span className="nav-active-dot" />
            )}
          </a>
          <a
            className={`nav-item ${activeSection === "property" ? "active" : ""}`}
            href="#property"
            aria-label="Property valuation"
            aria-current={activeSection === "property" ? "location" : undefined}
          >
            <Icon name="home" />
            <span>Property valuation</span>
            {activeSection === "property" && (
              <span className="nav-active-dot" />
            )}
          </a>
          <a
            className={`nav-item ${activeSection === "breakdown" ? "active" : ""}`}
            href="#breakdown"
            aria-label="Financial breakdown"
            aria-current={
              activeSection === "breakdown" ? "location" : undefined
            }
          >
            <Icon name="chart" />
            <span>Financial breakdown</span>
            {activeSection === "breakdown" && (
              <span className="nav-active-dot" />
            )}
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon">
              <Icon name="shield" size={23} />
            </span>
            <h3>Clarity before commitment.</h3>
            <p>
              Understand your borrowing potential. Plan your next move with
              confidence.
            </p>
            <button className="text-button" onClick={() => setShowMethod(true)}>
              How it works <Icon name="arrow" size={15} />
            </button>
          </div>
          <div className="private-note">
            <Icon name="shield" size={15} />
            <span>
              Private by design
              <br />
              <small>Calculations stay in your browser</small>
            </span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Financial tools <span>/</span>{" "}
            <strong>Loan eligibility calculator</strong>
          </div>
          <div className="topbar-right">
            <span className="live-status">
              <i /> All calculations live
            </span>
            <span className="header-avatar">JF</span>
          </div>
        </header>
        <main id="main">
          <div className="page-heading">
            <div>
              <div className="eyebrow">PLAN SMARTER. BORROW BETTER.</div>
              <h1>
                Your next chapter,
                <br className="mobile-break" /> within reach<span>.</span>
              </h1>
              <p>
                Discover your loan eligibility with a clear view of your
                finances.
              </p>
            </div>
            <div className="heading-actions">
              <button
                className="button button-white"
                onClick={() => setResetOpen(true)}
              >
                <Icon name="reset" size={16} /> Reset
              </button>
              <button
                className="button button-navy"
                onClick={() => {
                  setEmailError("");
                  setEmailConsent(false);
                  setPrintEmailOpen(true);
                }}
              >
                <Icon name="print" size={16} /> Print summary
              </button>
            </div>
          </div>
          <div className="context-bar">
            <span>
              <Icon name="home" size={16} />
              <strong>Loan eligibility workspace</strong>
            </span>
            <span>
              <Icon name="shield" size={15} /> No sign-up. Your entries stay on
              this page unless you choose to email the summary.
            </span>
            <span className="estimate-pill">INDICATIVE ESTIMATE</span>
          </div>
          <div className="loan-product-picker">
            <span className="field-label">Choose loan type</span>
            <div
              className="loan-product-tabs"
              role="tablist"
              aria-label="Loan type"
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                  return;
                const currentIndex = LOAN_PRODUCTS.findIndex(
                  (item) => item.id === selectedProduct,
                );
                const nextIndex =
                  (currentIndex +
                    (event.key === "ArrowRight" ? 1 : -1) +
                    LOAN_PRODUCTS.length) %
                  LOAN_PRODUCTS.length;
                const nextProduct = LOAN_PRODUCTS[nextIndex];
                setSelectedProduct(nextProduct.id);
                document.getElementById(`loan-tab-${nextProduct.id}`)?.focus();
                event.preventDefault();
              }}
            >
              {LOAN_PRODUCTS.map((item) => (
                <button
                  key={item.id}
                  id={`loan-tab-${item.id}`}
                  type="button"
                  role="tab"
                  tabIndex={selectedProduct === item.id ? 0 : -1}
                  aria-selected={selectedProduct === item.id}
                  aria-controls="loan-type-panel"
                  className={`loan-product-tab ${selectedProduct === item.id ? "active" : ""}`}
                  onClick={() => setSelectedProduct(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div
              id="loan-type-panel"
              role="tabpanel"
              tabIndex={0}
              aria-labelledby={`loan-tab-${selectedProduct}`}
              className="loan-type-note"
            >
              Indicative {product.label.toLowerCase()} estimate. Interest rate,
              tenure and FOIR are configurable assumptions, not a lender quote
              or approval.{" "}
              {propertySecured
                ? "Property value and LTV are included as an additional limit."
                : "Property value and LTV are not used for this loan type."}
            </div>
          </div>
          {sample && (
            <div className="sample-note">
              <Icon name="info" size={16} />
              <span>
                Start with our illustrative example, or replace the amounts with
                your own.
              </span>
              <button onClick={reset}>
                Start blank <Icon name="arrow" size={14} />
              </button>
            </div>
          )}
          <div className="stats-grid">
            {[
              {
                label: "Gross monthly income",
                value: result.totals.gross,
                icon: "wallet",
                note:
                  applicants.length +
                  (applicants.length === 1 ? " applicant" : " applicants") +
                  " · all income sources",
              },
              {
                label: "Eligible monthly income",
                value: result.totals.eligible,
                icon: "chart",
                note: "After inclusion rules & deductions",
              },
              {
                label: "Existing monthly EMIs",
                value: result.totals.obligations,
                icon: "wallet",
                note: "Combined financial commitments",
              },
              {
                label: "Available EMI capacity",
                value: result.capacity,
                icon: "sliders",
                note: "At " + settings.foir + "% FOIR limit",
              },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={"stat-card " + (i === 3 ? "stat-highlight" : "")}
              >
                <div className="stat-top">
                  <span>{stat.label}</span>
                  <Icon name={stat.icon} size={18} />
                </div>
                <strong>{currency(stat.value)}</strong>
                <small>{stat.note}</small>
              </div>
            ))}
          </div>
          <div className="dashboard-grid">
            <div className="input-column">
              <section id="applicants" className="section-block">
                <SectionHeading
                  number="01"
                  title="Applicant profiles"
                  description="A complete picture starts with your income."
                  action={
                    <button
                      className="button button-outline"
                      onClick={() => {
                        setSample(false);
                        setApplicants((previous) => [
                          ...previous,
                          createApplicant(crypto.randomUUID()),
                        ]);
                      }}
                    >
                      <Icon name="plus" size={15} /> Add co-applicant
                    </button>
                  }
                />
                {applicants.map((applicant, index) => (
                  <ApplicantCard
                    key={applicant.id}
                    applicant={applicant}
                    index={index}
                    update={(updated) => {
                      setSample(false);
                      setApplicants((previous) =>
                        previous.map((a) =>
                          a.id === updated.id ? updated : a,
                        ),
                      );
                    }}
                    remove={() =>
                      setApplicants((previous) =>
                        previous.filter((a) => a.id !== applicant.id),
                      )
                    }
                  />
                ))}
                <div className="subtle-note">
                  <Icon name="info" size={15} />
                  <span>
                    Income is converted to monthly values. CIBIL is
                    informational; age must be 18–70 and limits the maximum loan
                    tenure.
                  </span>
                </div>
              </section>
              <section id="parameters" className="section-block">
                <SectionHeading
                  number="02"
                  title="Loan assumptions"
                  description={`Adjust the indicative assumptions for this ${product.label.toLowerCase()}.`}
                />
                <div className="panel preferences">
                  <div className="controls-grid">
                    <RangeControl
                      label="Interest rate"
                      value={settings.interestRate}
                      min={0}
                      max={25}
                      step={0.05}
                      unit="%"
                      onChange={(interestRate) =>
                        changeSetting({ interestRate })
                      }
                    />
                    <RangeControl
                      label="Loan tenure"
                      value={Math.min(
                        settings.tenureYears,
                        Math.max(1, ageMaxTenure),
                      )}
                      min={1}
                      max={Math.max(1, ageMaxTenure)}
                      unit=" yrs"
                      disabled={!ageEligibility.eligible || ageMaxTenure <= 1}
                      onChange={(tenureYears) => changeSetting({ tenureYears })}
                    />
                  </div>
                  <p className="age-tenure-note">
                    {ageEligibility.eligible
                      ? `Age limit automatically sets a maximum tenure of ${ageMaxTenure} years based on the oldest applicant (age ${ageEligibility.oldestAge}). You can choose a shorter term.`
                      : ageEligibility.message}
                  </p>
                  <div className="foir-control">
                    <RangeControl
                      label="FOIR limit"
                      value={settings.foir}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(foir) => changeSetting({ foir })}
                    />
                    <div className="foir-explainer">
                      <Icon name="info" size={17} />
                      <p>
                        <strong>What is FOIR?</strong>The share of eligible
                        income assumed to be available for all EMIs. Adjust this
                        assumption to explore an indicative estimate; lender
                        policies vary.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
              <section id="property" className="section-block">
                <SectionHeading
                  number="03"
                  title="Property valuation"
                  description={
                    propertySecured
                      ? "Check how property value affects your secured-loan estimate."
                      : `Property valuation is not applied to the ${product.label.toLowerCase()} estimate.`
                  }
                />
                {propertySecured ? (
                  <div className="panel property-panel">
                    <div className="form-grid three-col">
                      <Field label="Agreement value">
                        <NumberInput
                          prefix="₹"
                          value={settings.agreement}
                          onChange={(agreement) =>
                            changePropertySetting({ agreement })
                          }
                        />
                      </Field>
                      <Field label="Market value">
                        <NumberInput
                          prefix="₹"
                          value={settings.market}
                          onChange={(market) =>
                            changePropertySetting({ market })
                          }
                        />
                      </Field>
                      <Field label="Bank valuation">
                        <NumberInput
                          prefix="₹"
                          value={settings.bank}
                          onChange={(bank) => changePropertySetting({ bank })}
                        />
                      </Field>
                    </div>
                    <div className="property-rules">
                      <Field label="Applicable valuation rule">
                        <select
                          value={settings.valuationRule}
                          onChange={(e) =>
                            changePropertySetting({
                              valuationRule: e.target.value as ValuationRule,
                            })
                          }
                        >
                          <option value="lowest">
                            Lowest of all three valuations
                          </option>
                          <option value="agreement">Agreement value</option>
                          <option value="market">Market value</option>
                          <option value="bank">Bank valuation</option>
                        </select>
                      </Field>
                      <RangeControl
                        label="Loan-to-value (LTV)"
                        value={settings.ltv}
                        min={0}
                        max={100}
                        unit="%"
                        onChange={(ltv) => changeSetting({ ltv })}
                      />
                    </div>
                    <div className="valuation-result">
                      <span>
                        Applicable value{" "}
                        <strong>{currency(result.property.applicable)}</strong>
                      </span>
                      <Icon name="arrow" size={17} />
                      <span>
                        LTV-based loan limit{" "}
                        <strong>{currency(result.property.limit)}</strong>
                      </span>
                    </div>
                    {result.property.applicable === 0 && (
                      <p className="validation-note">
                        Enter a positive value for each valuation required by
                        your selected rule to calculate eligibility.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="panel property-panel">
                    <p>
                      For this loan type, the estimate is based on income
                      capacity and loan assumptions; property valuation and LTV
                      are excluded.
                    </p>
                  </div>
                )}
              </section>
              <section id="breakdown" className="section-block">
                <SectionHeading
                  number="04"
                  title="The bigger financial picture"
                  description="Understand where your money goes."
                />
                <div className="breakdown-grid">
                  <div className="panel chart-panel">
                    <h3>Income vs. obligations</h3>
                    <p className="panel-subtitle">
                      Monthly household cash flow
                    </p>
                    <IncomeChart
                      income={result.totals.eligible}
                      existing={result.totals.obligations}
                      proposed={result.emi}
                    />
                  </div>
                  <div className="panel chart-panel">
                    <h3>Applicant contribution</h3>
                    <p className="panel-subtitle">
                      Every applicant makes a difference
                    </p>
                    <ContributionChart
                      applicants={applicants}
                      eligible={result.summaries.map((s) => s.eligible)}
                    />
                  </div>
                </div>
                <details className="panel methodology">
                  <summary>
                    How your eligibility is calculated{" "}
                    <Icon name="info" size={16} />
                  </summary>
                  <div>
                    <p>
                      <strong>Eligible monthly income</strong> = sum of each
                      income source × inclusion percentage − applicant
                      deductions (floored at zero per applicant).
                    </p>
                    <p>
                      <strong>Available EMI</strong> = eligible monthly income ×
                      FOIR limit − existing EMIs (minimum zero).
                    </p>
                    <p>
                      <strong>Income-based principal</strong> = EMI × [1 − (1 +
                      r)<sup>−n</sup>] ÷ r, where r is the monthly interest rate
                      and n is the number of months. At zero interest, principal
                      = EMI × n.
                    </p>
                    <p>
                      <strong>Final estimate</strong> ={" "}
                      {propertySecured
                        ? "lower of income-based principal and applicable property valuation × LTV."
                        : "income-based principal; property valuation and LTV are not applied for this loan type."}{" "}
                      Existing EMIs remain included for the full calculation;
                      remaining tenure does not automatically exclude them.
                    </p>
                    <p>
                      Calculations retain precision until display. Principal is
                      rounded down to paise; displayed figures are rounded to
                      rupees. Repayment uses unrounded EMI × months and excludes
                      fees, insurance, taxes, and rate changes.
                    </p>
                  </div>
                </details>
              </section>
            </div>
            <aside
              className="results-column"
              aria-label="Loan eligibility summary"
            >
              <div className="sticky-summary">
                {!ageEligibility.eligible && (
                  <div className="age-ineligible-alert" role="alert">
                    <strong>Age check: an estimate isn’t available yet.</strong>
                    <span>{ageEligibility.message}</span>
                    <small>
                      Home lending commonly requires applicants to be at least
                      18, with the loan repaid before the maximum age. Please
                      check the date of birth for every applicant or contact the
                      lender to discuss your options.
                    </small>
                  </div>
                )}
                <section className="eligibility-card">
                  <div className="eligibility-card-top">
                    <span>
                      <i /> YOUR BORROWING POTENTIAL
                    </span>
                    <Icon name="home" size={23} />
                  </div>
                  <p>Estimated {product.label.toLowerCase()} eligibility</p>
                  <h2 aria-live="polite" aria-atomic="true">
                    {compactCurrency(result.principal)}
                  </h2>
                  <div className="exact-amount">
                    {currency(result.principal)} <span>estimated maximum</span>
                  </div>
                  <div className="eligibility-divider" />
                  <div className="estimated-emi">
                    <span>Estimated monthly EMI</span>
                    <strong>
                      {currency(result.emi)}
                      <small> /mo</small>
                    </strong>
                  </div>
                  <div className="loan-terms">
                    <span>{result.tenureYears} years</span>
                    <span>·</span>
                    <span>{settings.interestRate}% p.a.</span>
                    <span>·</span>
                    <span>Reducing balance</span>
                  </div>
                  <div className="eligibility-note">
                    <Icon
                      name={result.principal > 0 ? "check" : "info"}
                      size={16}
                    />
                    {result.principal > 0
                      ? "Limited by " + result.limitingFactor.toLowerCase()
                      : result.eligibilityMessage ||
                        "Add income to get started"}
                  </div>
                </section>
                <section className="panel eligibility-breakdown">
                  <h3>Behind your estimate</h3>
                  <div className="summary-line">
                    <span>Income-based eligibility</span>
                    <strong>{compactCurrency(result.incomeLimit)}</strong>
                  </div>
                  <div className="summary-line">
                    <span>
                      {propertySecured
                        ? "LTV-based eligibility"
                        : "Property / LTV limit"}
                    </span>
                    <strong>
                      {propertySecured
                        ? compactCurrency(result.property.limit)
                        : "Not applied"}
                    </strong>
                  </div>
                  <div className="limit-note">
                    <Icon name="info" size={14} />
                    <span>
                      {propertySecured
                        ? "The lower of income capacity and the property LTV limit determines this estimate."
                        : "This loan type uses income capacity only; property value and LTV are excluded."}
                    </span>
                  </div>
                  <div className="summary-divider" />
                  <h3>Repayment breakdown</h3>
                  <RepaymentChart
                    principal={result.principal}
                    interest={result.interest}
                  />
                  <div className="summary-line">
                    <span>Total interest</span>
                    <strong>{currency(result.interest)}</strong>
                  </div>
                  <div className="summary-line total-line">
                    <span>Total repayment</span>
                    <strong>{currency(result.repayment)}</strong>
                  </div>
                  <p className="summary-footnote">
                    Over {result.tenureYears * 12} monthly instalments. Fees
                    excluded.
                  </p>
                </section>
                <section className="panel foir-panel">
                  <div className="foir-title">
                    <h3>Your FOIR breakdown</h3>
                    <span
                      className={
                        result.foir > settings.foir + 0.01 ? "foir-over" : ""
                      }
                    >
                      {result.foir.toFixed(1)}%
                    </span>
                  </div>
                  <div className="foir-track">
                    <span
                      style={{
                        width: Math.min(100, result.foir) + "%",
                        background:
                          result.foir > settings.foir + 0.01
                            ? "#b45d43"
                            : undefined,
                      }}
                    />
                    <i style={{ left: Math.min(99, settings.foir) + "%" }} />
                  </div>
                  <div className="foir-track-label">
                    <span>0%</span>
                    <span>Limit: {settings.foir}%</span>
                    <span>100%</span>
                  </div>
                  <div className="formula">
                    <span>
                      {currency(result.totals.obligations)} +{" "}
                      {currency(result.emi)}
                    </span>
                    <span>
                      {currency(result.totals.eligible)} eligible income
                    </span>
                  </div>
                  <p className="formula-caption">
                    (Existing EMIs + proposed EMI) ÷ income × 100
                    {result.totals.eligible === 0
                      ? " · not applicable without income"
                      : ""}
                  </p>
                  <div className="capacity-line">
                    <span>Maximum proposed EMI</span>
                    <strong>{currency(result.capacity)}</strong>
                  </div>
                  {result.totals.obligations >
                    (result.totals.eligible * settings.foir) / 100 && (
                    <p className="validation-note">
                      Existing obligations exceed the selected FOIR allowance.
                    </p>
                  )}
                </section>
                <div className="estimate-disclaimer">
                  <Icon name="shield" size={18} />
                  <p>
                    A planning estimate, not a loan offer. Final terms depend on
                    lender policy, credit assessment and property verification.
                  </p>
                </div>
              </div>
            </aside>
          </div>
          {children}
        </main>
      </div>
      {resetOpen && (
        <Modal titleId="reset-title" onClose={() => setResetOpen(false)}>
          <h2 id="reset-title">Start a fresh calculation?</h2>
          <p>
            This clears your applicant profiles, income, existing loans and
            property amounts. Loan preferences return to the illustrative
            defaults.
          </p>
          <div className="modal-actions">
            <button
              className="button button-white"
              autoFocus
              onClick={() => setResetOpen(false)}
            >
              Keep editing
            </button>
            <button className="button button-navy" onClick={reset}>
              Reset calculator
            </button>
          </div>
        </Modal>
      )}
      {printEmailOpen && (
        <Modal
          titleId="email-print-title"
          onClose={() => {
            if (!emailSending) setPrintEmailOpen(false);
          }}
        >
          <h2 id="email-print-title">Email your summary, then print</h2>
          <p>
            The loan estimate and applicant names, contact details, dates of
            birth, CIBIL scores, and existing EMI details will be sent to{" "}
            <strong>Info@javi.co.in</strong> through the configured
            email service. EmailJS and the recipient may retain the message.
            This calculator does not store your entries. PAN is not collected or
            included.
          </p>
          <label className="email-consent">
            <input
              type="checkbox"
              checked={emailConsent}
              disabled={emailSending}
              onChange={(event) => setEmailConsent(event.target.checked)}
            />
            <span>I agree to send these details by email before printing.</span>
          </label>
          {emailError && (
            <p className="email-error" role="alert">
              {emailError}
            </p>
          )}
          <div className="modal-actions">
            <button
              className="button button-white"
              disabled={emailSending}
              onClick={() => setPrintEmailOpen(false)}
            >
              Cancel
            </button>
            <button
              className="button button-navy"
              disabled={!emailConsent || emailSending}
              onClick={sendEmailAndPrint}
            >
              {emailSending ? "Sending email…" : "Send email & print"}
            </button>
          </div>
        </Modal>
      )}
      {showMethod && (
        <Modal titleId="method-title" onClose={() => setShowMethod(false)}>
          <h2 id="method-title">Your path to a clearer estimate</h2>
          <ol>
            <li>
              Add each applicant’s income, inclusion percentages, deductions and
              existing EMIs.
            </li>
            <li>Set an interest rate, tenure and FOIR assumption.</li>
            <li>Enter property values and choose an LTV rule.</li>
            <li>Review the lower of your income and property limits.</li>
          </ol>
          <p>
            No bank policy is assumed. The opening figures are illustrative, and
            your entries are held only in this page’s memory. Refreshing clears
            your edits.
          </p>
          <button
            className="button button-navy"
            autoFocus
            onClick={() => setShowMethod(false)}
          >
            Got it <Icon name="check" size={16} />
          </button>
        </Modal>
      )}
    </div>
  );
}
