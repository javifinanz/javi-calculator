export type IncomeType = "Salary" | "Business" | "Professional" | "Rental" | "Pension" | "Other";
export type Period = "monthly" | "yearly";
export type ValuationRule = "lowest" | "agreement" | "market" | "bank";
export type LoanProductId = "home-loan" | "personal-loan" | "lap" | "education-loan" | "vehicle-loan" | "top-up-loan";
export interface IncomeSource { id: string; type: IncomeType; amount: number; period: Period; eligiblePercent: number }
export interface ExistingLoan { id: string; type: string; outstanding: number; emi: number; remainingMonths: number }
export interface Applicant {
  id: string; name: string; contactEmail: string; contactPhone: string; dob: string; employment: string; cibil: string;
  incomes: IncomeSource[]; deductions: number; deductionPeriod: Period; loans: ExistingLoan[];
}
export interface LoanSettings {
  interestRate: number; tenureYears: number; foir: number; ltv: number;
  agreement: number; market: number; bank: number; valuationRule: ValuationRule;
}
export type LoanAssumptions = Pick<LoanSettings, "interestRate" | "tenureYears" | "foir" | "ltv">;
