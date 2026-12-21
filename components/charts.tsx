import type { Applicant } from "@/types/calculator";
import { compactCurrency, currency } from "@/lib/calculations/loan";
export function RepaymentChart({ principal, interest }: { principal: number; interest: number }) {
  const total = principal + interest;
  const share = total > 0 ? principal / total * 100 : 0;
  return <div className="repayment-chart"><div className="donut"><svg viewBox="0 0 120 120" role="img" aria-label={"Principal " + currency(principal) + ", interest " + currency(interest)}><circle cx="60" cy="60" r="48" fill="none" stroke="#e8eef0" strokeWidth="13"/><circle cx="60" cy="60" r="48" fill="none" stroke="var(--navy)" strokeWidth="13" pathLength="100" strokeDasharray={share + " 100"} transform="rotate(-90 60 60)"/>{total > 0 && <circle cx="60" cy="60" r="48" fill="none" stroke="var(--teal)" strokeWidth="13" pathLength="100" strokeDasharray={(100 - share) + " 100"} strokeDashoffset={-share} transform="rotate(-90 60 60)"/>}</svg><div className="donut-label"><strong>{total ? Math.round(share) + "%" : "—"}</strong><span>principal</span></div></div><div className="chart-legend"><div><span className="dot navy"/> Principal<strong>{compactCurrency(principal)}</strong></div><div><span className="dot teal"/> Interest<strong>{compactCurrency(interest)}</strong></div></div></div>;
}
export function IncomeChart({ income, existing, proposed }: { income: number; existing: number; proposed: number }) {
  const scale = Math.max(income, existing + proposed, 1);
  const available = Math.max(0, income - existing - proposed);
  return <div className="income-chart" role="img" aria-label={"Eligible income " + currency(income) + ", existing EMIs " + currency(existing) + ", proposed EMI " + currency(proposed) + ", remaining " + currency(available)}>
    <div className="bar-label"><span>Eligible income</span><strong>{currency(income)}</strong></div><div className="chart-track"><div className="chart-fill income-fill" style={{ width: income / scale * 100 + "%" }}/></div>
    <div className="bar-label"><span>Monthly obligations</span><strong>{currency(existing + proposed)}</strong></div><div className="chart-track stacked"><div className="existing-fill" style={{ width: existing / scale * 100 + "%" }}/><div className="proposed-fill" style={{ width: proposed / scale * 100 + "%" }}/></div>
    <div className="mini-legend"><span><i className="dot navy"/>Existing EMI</span><span><i className="dot teal"/>Proposed EMI</span></div><div className="remaining-income"><span>Income remaining after EMIs</span><strong>{currency(available)}<small> /mo</small></strong></div>
  </div>;
}
export function ContributionChart({ applicants, eligible }: { applicants: Applicant[]; eligible: number[] }) {
  const total = eligible.reduce((a, b) => a + b, 0);
  const colors = ["#2d216d", "#6b59ad", "#9a8acb", "#5b5670", "#c1b6e2"];
  return <div className="contribution-chart">{applicants.map((applicant, i) => <div className="contribution-row" key={applicant.id}><div className="bar-label"><span>{applicant.name || (i === 0 ? "Main applicant" : "Co-applicant " + i)}</span><strong>{total ? Math.round(eligible[i] / total * 100) : 0}% <small>· {currency(eligible[i])}</small></strong></div><div className="chart-track"><div className="chart-fill" style={{ background: colors[i % colors.length], width: (total ? eligible[i] / total * 100 : 0) + "%" }}/></div></div>)}<p className="chart-footnote">Share of combined eligible monthly income.</p></div>;
}
