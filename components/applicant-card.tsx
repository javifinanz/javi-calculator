"use client";
import type { Applicant, IncomeType, Period } from "@/types/calculator";
import { EMPLOYMENT_TYPES, INCOME_TYPES, LOAN_TYPES } from "@/constants/calculator";
import { applicantSummary, currency, getApplicantAge, MAX_LOAN_AGE, MIN_LOAN_AGE } from "@/lib/calculations/loan";
import { Field, Icon, NumberInput } from "./ui";

export function ApplicantCard({ applicant, index, update, remove }: { applicant: Applicant; index: number; update: (applicant: Applicant) => void; remove: () => void }) {
  const summary = applicantSummary(applicant);
  const change = (patch: Partial<Applicant>) => update({ ...applicant, ...patch });
  const now = new Date();
  const toDateInput = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  const minimumDob = new Date(now);
  minimumDob.setFullYear(minimumDob.getFullYear() - MAX_LOAN_AGE);
  const maximumDob = new Date(now);
  maximumDob.setFullYear(maximumDob.getFullYear() - MIN_LOAN_AGE);
  const applicantAge = getApplicantAge(applicant.dob, now);
  const ageHint = !applicant.dob
    ? `Required to check the minimum age of ${MIN_LOAN_AGE} and the age-${MAX_LOAN_AGE} tenure limit.`
    : applicantAge === null
      ? "Enter a valid date of birth."
      : applicantAge < MIN_LOAN_AGE
        ? `Applicant must be at least ${MIN_LOAN_AGE} years old.`
        : applicantAge >= MAX_LOAN_AGE
          ? `Applicant must be under ${MAX_LOAN_AGE} to have a loan tenure.`
          : `Age ${applicantAge} · maximum tenure ${Math.min(30, MAX_LOAN_AGE - applicantAge)} years.`;
  const invalidCibil = !!applicant.cibil && (!Number.isInteger(+applicant.cibil) || +applicant.cibil < 300 || +applicant.cibil > 900);
  return <article className="applicant-card">
    <div className="applicant-header"><div className="applicant-identity"><span className="avatar"><Icon name="users" size={18}/></span><div><h3>{index === 0 ? "Main applicant" : "Co-applicant " + index}</h3><span>{applicant.name || (index === 0 ? "Your financial profile" : "Additional household income")}</span></div></div>{index === 0 ? <span className="badge">PRIMARY</span> : <button className="icon-button danger" aria-label={"Remove co-applicant " + index} onClick={remove}><Icon name="close" size={17}/></button>}</div>
    <div className="applicant-body">
      <div className="form-grid profile-fields">
        <Field label="Full name"><input type="text" value={applicant.name} maxLength={100} placeholder="Enter applicant name" autoComplete="off" onChange={e => change({ name: e.target.value })}/></Field>
        {index === 0 && <Field label="Contact email"><input type="email" value={applicant.contactEmail} maxLength={254} placeholder="name@example.com" autoComplete="email" onChange={e => change({ contactEmail: e.target.value })}/></Field>}
        {index === 0 && <Field label="Contact phone"><input type="tel" value={applicant.contactPhone} maxLength={30} placeholder="Include country code if needed" autoComplete="tel" onChange={e => change({ contactPhone: e.target.value })}/></Field>}
        <Field label="Date of birth" hint={ageHint}><input type="date" required value={applicant.dob} min={toDateInput(minimumDob)} max={toDateInput(maximumDob)} aria-invalid={applicantAge === null || applicantAge < MIN_LOAN_AGE || applicantAge >= MAX_LOAN_AGE} onChange={e => change({ dob: e.target.value })}/></Field>
        <Field label="Employment type"><select value={applicant.employment} onChange={e => change({ employment: e.target.value })}>{EMPLOYMENT_TYPES.map(type => <option key={type}>{type}</option>)}</select></Field>
        <Field label="CIBIL score" hint={invalidCibil ? "Enter a score from 300 to 900, or leave blank." : "Optional · informational only"}>
          <input type="number" inputMode="numeric" min={300} max={900} step={1} value={applicant.cibil} placeholder="e.g. 750" aria-invalid={invalidCibil} onChange={e => change({ cibil: e.target.value })}/>
        </Field>
      </div>
      <div className="subsection-heading"><h4><Icon name="wallet" size={16}/> Income sources</h4><button className="text-button" onClick={() => change({ incomes: [...applicant.incomes, { id: crypto.randomUUID(), type: "Other", amount: 0, period: "monthly", eligiblePercent: 100 }] })}><Icon name="plus" size={14}/> Add income</button></div>
      {applicant.incomes.map((source, i) => <div className="income-row" key={source.id}>
        <Field label="Income type"><select aria-label={"Income type " + (i + 1)} value={source.type} onChange={e => change({ incomes: applicant.incomes.map(s => s.id === source.id ? { ...s, type: e.target.value as IncomeType } : s) })}>{INCOME_TYPES.map(type => <option key={type}>{type}</option>)}</select></Field>
        <Field label="Gross amount"><NumberInput label={"Gross income " + (i + 1)} prefix="₹" value={source.amount} onChange={amount => change({ incomes: applicant.incomes.map(s => s.id === source.id ? { ...s, amount } : s) })}/></Field>
        <Field label="Frequency"><select value={source.period} onChange={e => change({ incomes: applicant.incomes.map(s => s.id === source.id ? { ...s, period: e.target.value as Period } : s) })}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></Field>
        <Field label="Include"><NumberInput label={"Eligible income percentage " + (i + 1)} value={source.eligiblePercent} max={100} suffix="%" onChange={eligiblePercent => change({ incomes: applicant.incomes.map(s => s.id === source.id ? { ...s, eligiblePercent } : s) })}/></Field>
        <button className="icon-button row-remove" aria-label={"Remove income source " + (i + 1)} disabled={applicant.incomes.length === 1} onClick={() => change({ incomes: applicant.incomes.filter(s => s.id !== source.id) })}><Icon name="close" size={15}/></button>
      </div>)}
      <div className="deduction-row"><div><span className="field-label">Taxes & other deductions</span><p>Exclude EMIs entered below.</p></div><NumberInput label="Deductions amount" prefix="₹" value={applicant.deductions} onChange={deductions => change({ deductions })}/><select aria-label="Deductions frequency" value={applicant.deductionPeriod} onChange={e => change({ deductionPeriod: e.target.value as Period })}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
      <div className="subsection-heading"><h4><Icon name="wallet" size={16}/> Existing loan obligations <span className="count">{applicant.loans.length}</span></h4><button className="text-button" onClick={() => change({ loans: [...applicant.loans, { id: crypto.randomUUID(), type: "Personal loan", outstanding: 0, emi: 0, remainingMonths: 12 }] })}><Icon name="plus" size={14}/> Add loan</button></div>
      {applicant.loans.length === 0 && <div className="empty-loans">No existing loans. Add one if you currently pay an EMI.</div>}
      {applicant.loans.map((loan, i) => <div className="loan-row" key={loan.id}>
        <Field label="Loan type"><select value={loan.type} onChange={e => change({ loans: applicant.loans.map(l => l.id === loan.id ? { ...l, type: e.target.value } : l) })}>{LOAN_TYPES.map(type => <option key={type}>{type}</option>)}</select></Field>
        <Field label="Outstanding"><NumberInput label={"Outstanding amount " + (i + 1)} prefix="₹" value={loan.outstanding} onChange={outstanding => change({ loans: applicant.loans.map(l => l.id === loan.id ? { ...l, outstanding } : l) })}/></Field>
        <Field label="Monthly EMI"><NumberInput label={"Existing monthly EMI " + (i + 1)} prefix="₹" value={loan.emi} onChange={emi => change({ loans: applicant.loans.map(l => l.id === loan.id ? { ...l, emi } : l) })}/></Field>
        <Field label="Months left"><NumberInput label={"Remaining tenure " + (i + 1)} max={600} value={loan.remainingMonths} onChange={remainingMonths => change({ loans: applicant.loans.map(l => l.id === loan.id ? { ...l, remainingMonths } : l) })}/></Field>
        <button className="icon-button row-remove" aria-label={"Remove existing loan " + (i + 1)} onClick={() => change({ loans: applicant.loans.filter(l => l.id !== loan.id) })}><Icon name="close" size={15}/></button>
      </div>)}
      {applicant.loans.some(l => l.emi > 0 && (l.remainingMonths === 0 || l.outstanding === 0)) && <p className="validation-note">Check loan balance and remaining tenure. Every entered EMI is included in obligations.</p>}
    </div>
    <details className="individual-summary"><summary><span><Icon name="chart" size={16}/> Individual financial summary</span><strong>{currency(summary.eligible)}<small> /mo</small><span className="summary-chevron">⌄</span></strong></summary><div className="individual-grid">{[["Gross income", summary.gross], ["Included income", summary.included], ["Deductions", summary.deductions], ["Eligible income", summary.eligible], ["Existing EMIs", summary.obligations], ["Net after deductions & EMIs", summary.net]].map(([label, value]) => <div key={label as string}><span>{label}</span><strong>{currency(value as number)}</strong></div>)}</div></details>
  </article>;
}
