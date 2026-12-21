import type {
  Applicant,
  IncomeType,
  LoanAssumptions,
  LoanProductId,
  LoanSettings,
} from "../types/calculator";
export const INCOME_TYPES: IncomeType[] = [
  "Salary",
  "Business",
  "Professional",
  "Rental",
  "Pension",
  "Other",
];
export const EMPLOYMENT_TYPES = [
  "Salaried",
  "Business owner",
  "Self-employed professional",
  "Retired / pensioner",
  "Other",
];
export const LOAN_TYPES = [
  "Home loan",
  "Personal loan",
  "Vehicle loan",
  "Education loan",
  "Business loan",
  "Credit card",
  "Other",
];
export const LOAN_PRODUCTS: { id: LoanProductId; label: string }[] = [
  { id: "home-loan", label: "Home Loan" },
  { id: "personal-loan", label: "Personal Loan" },
  { id: "lap", label: "Loan Against Property (LAP)" },
  { id: "education-loan", label: "Education Loan" },
  { id: "vehicle-loan", label: "Vehicle Loan" },
  { id: "top-up-loan", label: "Top-up Loan" },
] as const;
export const DEFAULT_SETTINGS: LoanSettings = {
  interestRate: 8.5,
  tenureYears: 20,
  foir: 50,
  ltv: 80,
  agreement: 10000000,
  market: 10500000,
  bank: 10000000,
  valuationRule: "lowest",
};
export function createLoanAssumptions(): Record<
  LoanProductId,
  LoanAssumptions
> {
  return Object.fromEntries(
    LOAN_PRODUCTS.map(({ id }) => [
      id,
      {
        interestRate: DEFAULT_SETTINGS.interestRate,
        tenureYears: DEFAULT_SETTINGS.tenureYears,
        foir: DEFAULT_SETTINGS.foir,
        ltv: DEFAULT_SETTINGS.ltv,
      },
    ]),
  ) as Record<LoanProductId, LoanAssumptions>;
}
export function createApplicant(id: string, sample = false): Applicant {
  const sampleDateOfBirth = new Date();
  sampleDateOfBirth.setFullYear(sampleDateOfBirth.getFullYear() - 35);
  const sampleDob = [
    sampleDateOfBirth.getFullYear(),
    String(sampleDateOfBirth.getMonth() + 1).padStart(2, "0"),
    String(sampleDateOfBirth.getDate()).padStart(2, "0"),
  ].join("-");
  return {
    id,
    name: "",
    contactEmail: "",
    contactPhone: "",
    dob: sample ? sampleDob : "",
    employment: "Salaried",
    cibil: "",
    incomes: [
      {
        id: id + "-income",
        type: "Salary",
        amount: sample ? 100000 : 0,
        period: "monthly",
        eligiblePercent: 100,
      },
    ],
    deductions: 0,
    deductionPeriod: "monthly",
    loans: sample
      ? [
          {
            id: id + "-loan",
            type: "Vehicle loan",
            outstanding: 350000,
            emi: 10000,
            remainingMonths: 36,
          },
        ]
      : [],
  };
}
