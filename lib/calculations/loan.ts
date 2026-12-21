import type {
  Applicant,
  LoanSettings,
  Period,
  ValuationRule,
} from "../../types/calculator";
export const MIN_LOAN_AGE = 18;
export const MAX_LOAN_AGE = 70;
export const MAX_LOAN_TENURE_YEARS = 30;

export function getApplicantAge(
  dob: string,
  today = new Date(),
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const birthYear = Number(yearText);
  const birthMonth = Number(monthText);
  const birthDay = Number(dayText);
  const birthDate = new Date(birthYear, birthMonth - 1, birthDay);
  if (
    birthDate.getFullYear() !== birthYear ||
    birthDate.getMonth() !== birthMonth - 1 ||
    birthDate.getDate() !== birthDay
  )
    return null;
  const ageToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  if (birthDate > ageToday) return null;
  let age = ageToday.getFullYear() - birthYear;
  if (
    ageToday.getMonth() < birthMonth - 1 ||
    (ageToday.getMonth() === birthMonth - 1 && ageToday.getDate() < birthDay)
  )
    age -= 1;
  return age;
}

export function getLoanAgeEligibility(
  applicants: Applicant[],
  today = new Date(),
) {
  if (applicants.length === 0) {
    return {
      eligible: false,
      maxTenureYears: null,
      oldestAge: null,
      message: "Add an applicant to calculate age-based eligibility.",
    };
  }
  const ages = applicants.map((applicant) =>
    getApplicantAge(applicant.dob, today),
  );
  if (ages.some((age) => age === null)) {
    return {
      eligible: false,
      maxTenureYears: null,
      oldestAge: null,
      message:
        "Enter a valid date of birth for every applicant to check age eligibility.",
    };
  }
  if (ages.some((age) => age !== null && age < MIN_LOAN_AGE)) {
    return {
      eligible: false,
      maxTenureYears: null,
      oldestAge: Math.max(...ages.filter((age): age is number => age !== null)),
      message: `Every applicant must be at least ${MIN_LOAN_AGE} years old.`,
    };
  }
  const oldestAge = Math.max(
    ...ages.filter((age): age is number => age !== null),
  );
  if (oldestAge >= MAX_LOAN_AGE) {
    return {
      eligible: false,
      maxTenureYears: 0,
      oldestAge,
      message: `The oldest applicant is ${oldestAge}. No loan tenure remains before the maximum maturity age of ${MAX_LOAN_AGE}.`,
    };
  }
  const oldestApplicant = applicants.reduce((oldest, applicant) =>
    (getApplicantAge(applicant.dob, today) ?? -1) >
    (getApplicantAge(oldest.dob, today) ?? -1)
      ? applicant
      : oldest,
  );
  const [birthYear, birthMonth, birthDay] = oldestApplicant.dob
    .split("-")
    .map(Number);
  const maturityAgeDate = new Date(
    birthYear + MAX_LOAN_AGE,
    birthMonth - 1,
    birthDay,
  );
  const todayDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  let maxWholeYearTenure = 0;
  for (
    let years = Math.min(MAX_LOAN_TENURE_YEARS, MAX_LOAN_AGE - oldestAge);
    years >= 1;
    years -= 1
  ) {
    const maturityDate = new Date(
      todayDate.getFullYear() + years,
      todayDate.getMonth(),
      todayDate.getDate(),
    );
    if (maturityDate <= maturityAgeDate) {
      maxWholeYearTenure = years;
      break;
    }
  }
  if (maxWholeYearTenure < 1) {
    return {
      eligible: false,
      maxTenureYears: 0,
      oldestAge,
      message: `A full-year loan tenure would take the oldest applicant past the maximum maturity age of ${MAX_LOAN_AGE}.`,
    };
  }
  return {
    eligible: true,
    maxTenureYears: maxWholeYearTenure,
    oldestAge,
    message: "",
  };
}

export function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}
export function percent(value: number): number {
  return Math.min(100, nonNegative(value));
}
export function roundMoney(value: number): number {
  return Number.isFinite(value)
    ? Math.round((value + Number.EPSILON) * 100) / 100
    : 0;
}
export function monthly(value: number, period: Period): number {
  return nonNegative(value) / (period === "yearly" ? 12 : 1);
}
export function calculateEmi(
  principal: number,
  annualRate: number,
  months: number,
): number {
  if (
    ![principal, annualRate, months].every(Number.isFinite) ||
    principal <= 0 ||
    annualRate < 0 ||
    months < 1
  )
    return 0;
  const n = Math.floor(months),
    rate = annualRate / 1200;
  if (rate === 0) return principal / n;
  return nonNegative((principal * rate) / -Math.expm1(-n * Math.log1p(rate)));
}
export function reverseEmi(
  emi: number,
  annualRate: number,
  months: number,
): number {
  if (
    ![emi, annualRate, months].every(Number.isFinite) ||
    emi <= 0 ||
    annualRate < 0 ||
    months < 1
  )
    return 0;
  const n = Math.floor(months),
    rate = annualRate / 1200;
  return nonNegative(
    rate === 0 ? emi * n : (emi * -Math.expm1(-n * Math.log1p(rate))) / rate,
  );
}
export function calculateFoir(
  income: number,
  existingEmi: number,
  proposedEmi: number,
): number {
  return income > 0 && Number.isFinite(income)
    ? ((nonNegative(existingEmi) + nonNegative(proposedEmi)) / income) * 100
    : 0;
}
export function emiCapacity(
  income: number,
  obligations: number,
  limit: number,
): number {
  return Math.max(
    0,
    (nonNegative(income) * percent(limit)) / 100 - nonNegative(obligations),
  );
}
export function applicantSummary(applicant: Applicant) {
  const gross = applicant.incomes.reduce(
    (sum, source) => sum + monthly(source.amount, source.period),
    0,
  );
  const included = applicant.incomes.reduce(
    (sum, source) =>
      sum +
      (monthly(source.amount, source.period) *
        percent(source.eligiblePercent)) /
        100,
    0,
  );
  const deductions = monthly(applicant.deductions, applicant.deductionPeriod);
  const eligible = Math.max(0, included - deductions);
  const obligations = applicant.loans.reduce(
    (sum, loan) => sum + nonNegative(loan.emi),
    0,
  );
  return {
    gross,
    included,
    deductions,
    eligible,
    obligations,
    net: Math.max(0, gross - deductions - obligations),
  };
}
export function ltvLimit(
  values: { agreement: number; market: number; bank: number },
  rule: ValuationRule,
  ltv: number,
) {
  // Missing valuations must be supplied and are never silently excluded from the minimum.
  const applicable =
    rule === "lowest"
      ? Math.min(
          nonNegative(values.agreement),
          nonNegative(values.market),
          nonNegative(values.bank),
        )
      : nonNegative(values[rule]);
  return { applicable, limit: (applicable * percent(ltv)) / 100 };
}
export function calculateEligibility(
  applicants: Applicant[],
  settings: LoanSettings,
  options: {
    propertySecured?: boolean;
    ageEligible?: boolean;
    maxTenureYears?: number;
    ineligibilityReason?: string;
  } = {},
) {
  const summaries = applicants.map(applicantSummary);
  const totals = summaries.reduce(
    (sum, item) => ({
      gross: sum.gross + item.gross,
      eligible: sum.eligible + item.eligible,
      deductions: sum.deductions + item.deductions,
      obligations: sum.obligations + item.obligations,
      net: sum.net + item.net,
    }),
    { gross: 0, eligible: 0, deductions: 0, obligations: 0, net: 0 },
  );
  const capacity = emiCapacity(
    totals.eligible,
    totals.obligations,
    settings.foir,
  );
  const tenureYears = Math.min(
    nonNegative(settings.tenureYears),
    options.maxTenureYears ?? MAX_LOAN_TENURE_YEARS,
  );
  const months = Math.floor(tenureYears * 12);
  const incomeLimit = reverseEmi(capacity, settings.interestRate, months);
  const property = ltvLimit(settings, settings.valuationRule, settings.ltv);
  const propertySecured = options.propertySecured ?? true;
  // Principal is rounded down to paise so neither financial cap can be exceeded.
  const principal =
    options.ageEligible === false || months < 1
      ? 0
      : Math.floor(
          Math.min(
            incomeLimit,
            propertySecured ? property.limit : incomeLimit,
          ) * 100,
        ) / 100;
  const emi = calculateEmi(principal, settings.interestRate, months);
  const repayment = emi * months;
  return {
    summaries,
    totals,
    capacity,
    incomeLimit,
    property,
    principal,
    tenureYears: months / 12,
    emi,
    repayment,
    interest: Math.max(0, repayment - principal),
    foir: calculateFoir(totals.eligible, totals.obligations, emi),
    eligibilityMessage:
      options.ageEligible === false
        ? (options.ineligibilityReason ??
          "Applicant ages must meet the loan eligibility requirements.")
        : "",
    limitingFactor:
      !propertySecured || incomeLimit <= property.limit
        ? "Income capacity"
        : "Property valuation",
  };
}
export function currency(value: number, decimals = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
}
export function compactCurrency(value: number): string {
  if (value >= 10000000) return "₹" + (value / 10000000).toFixed(2) + " Cr";
  if (value >= 100000) return "₹" + (value / 100000).toFixed(2) + " L";
  return currency(value);
}
