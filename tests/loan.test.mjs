import { test } from "node:test";
import assert from "node:assert/strict";
import calculations from "../.test-build/lib/calculations/loan.js";
const { calculateEmi, reverseEmi, calculateFoir, emiCapacity, applicantSummary, ltvLimit, calculateEligibility, getApplicantAge, getLoanAgeEligibility, roundMoney, monthly, currency } = calculations;
import constants from "../.test-build/constants/calculator.js";
const { createApplicant, createLoanAssumptions, DEFAULT_SETTINGS, LOAN_PRODUCTS } = constants;
const near = (actual, expected, tolerance = 0.01) => assert.ok(Math.abs(actual - expected) <= tolerance, actual + " differs from " + expected);
test("loan products have separate editable assumptions", () => {
  const assumptions = createLoanAssumptions();
  assert.equal(LOAN_PRODUCTS.length, 6);
  assert.equal(new Set(LOAN_PRODUCTS.map(product => product.id)).size, LOAN_PRODUCTS.length);
  for (const product of LOAN_PRODUCTS) {
    assert.deepEqual(assumptions[product.id], {
      interestRate: DEFAULT_SETTINGS.interestRate,
      tenureYears: DEFAULT_SETTINGS.tenureYears,
      foir: DEFAULT_SETTINGS.foir,
      ltv: DEFAULT_SETTINGS.ltv,
    });
  }
  assumptions["home-loan"].interestRate = 9;
  assert.equal(assumptions["personal-loan"].interestRate, DEFAULT_SETTINGS.interestRate);
});
test("age eligibility requires every applicant to be 18 or older", () => {
  const today = new Date(2026, 9, 28);
  assert.equal(getApplicantAge("2008-10-28", today), 18);
  assert.equal(getApplicantAge("2008-10-29", today), 17);
  assert.equal(getApplicantAge("2027-01-01", today), null);
  assert.equal(getLoanAgeEligibility([createApplicant("a")], today).eligible, false);
  const adult = createApplicant("adult");
  adult.dob = "1961-10-28";
  const minor = createApplicant("minor");
  minor.dob = "2008-10-29";
  assert.equal(getLoanAgeEligibility([adult, minor], today).eligible, false);
});
test("oldest applicant automatically limits the tenure to age 70", () => {
  const today = new Date(2026, 9, 28);
  const primary = createApplicant("primary", true);
  primary.dob = "1961-10-28";
  const coApplicant = createApplicant("co-applicant");
  coApplicant.dob = "1986-10-28";
  const ageRule = getLoanAgeEligibility([primary, coApplicant], today);
  assert.equal(ageRule.eligible, true);
  assert.equal(ageRule.oldestAge, 65);
  assert.equal(ageRule.maxTenureYears, 5);
  const result = calculateEligibility([primary, coApplicant], DEFAULT_SETTINGS, {
    ageEligible: ageRule.eligible,
    maxTenureYears: ageRule.maxTenureYears,
  });
  assert.equal(result.tenureYears, 5);
  const age70 = createApplicant("age-70");
  age70.dob = "1956-10-28";
  assert.equal(getLoanAgeEligibility([age70], today).eligible, false);
  const age71 = createApplicant("age-71");
  age71.dob = "1955-10-28";
  assert.equal(getLoanAgeEligibility([age71], today).eligible, false);
});
test("age-based tenure does not extend past the exact age-70 birthday", () => {
  const today = new Date(2026, 9, 28);
  const applicant = createApplicant("applicant");
  applicant.dob = "1961-10-27";
  assert.equal(getLoanAgeEligibility([applicant], today).oldestAge, 65);
  assert.equal(getLoanAgeEligibility([applicant], today).maxTenureYears, 4);
  applicant.dob = "1961-10-29";
  assert.equal(getLoanAgeEligibility([applicant], today).maxTenureYears, 5);
  applicant.dob = "1957-10-27";
  const oneDayPast69thBirthday = getLoanAgeEligibility([applicant], today);
  assert.equal(oneDayPast69thBirthday.eligible, false);
  assert.equal(oneDayPast69thBirthday.maxTenureYears, 0);
});
test("standard reducing-balance EMI matches known example", () => near(calculateEmi(1000000, 10, 240), 9650.22));
test("reverse EMI recovers principal across rate and tenure combinations", () => {
  for (const rate of [0, 0.000001, 8.5, 25]) for (const months of [1, 12, 240, 360])
    near(reverseEmi(calculateEmi(2500000, rate, months), rate, months), 2500000);
});
test("zero interest divides principal equally across instalments", () => {
  near(calculateEmi(1200000, 0, 120), 10000); near(reverseEmi(10000, 0, 120), 1200000);
});
test("invalid EMI and reverse EMI arguments safely return zero", () => {
  for (const calculate of [calculateEmi, reverseEmi]) for (const args of [[NaN,8,120],[Infinity,8,120],[1,-1,12],[1,8,0],[1,8,-12],[-1,8,12],[1,Infinity,12],[1,8,NaN]]) assert.equal(calculate(...args), 0);
});
test("FOIR includes both existing and proposed EMIs", () => near(calculateFoir(100000, 10000, 40000), 50));
test("FOIR has a safe zero-income result", () => { assert.equal(calculateFoir(0, 1000, 1000), 0); assert.equal(calculateFoir(NaN, 0, 0), 0); });
test("EMI capacity deducts existing EMIs once and never becomes negative", () => {
  assert.equal(emiCapacity(100000, 10000, 50), 40000); assert.equal(emiCapacity(10000, 10000, 50), 0);
  assert.equal(emiCapacity(10000, 0, 150), 10000); assert.equal(emiCapacity(NaN, 0, 50), 0);
});
test("yearly income and deductions convert to monthly amounts", () => {
  const a = createApplicant("a"); a.incomes[0].amount = 1200000; a.incomes[0].period = "yearly"; a.deductions = 120000; a.deductionPeriod = "yearly";
  const sum = applicantSummary(a); assert.equal(sum.gross,100000); assert.equal(sum.eligible,90000); assert.equal(monthly(-100, "monthly"),0);
});
test("all six income types support independently configurable inclusion", () => {
  const a = createApplicant("a");
  a.incomes = ["Salary","Business","Professional","Rental","Pension","Other"].map((type,i) => ({ id:String(i),type,amount:10000,period:"monthly",eligiblePercent:50 }));
  const sum = applicantSummary(a); assert.equal(sum.gross,60000); assert.equal(sum.included,30000);
});
test("multiple loans sum independently of outstanding balances", () => {
  const a = createApplicant("a", true); a.loans.push({id:"b",type:"Personal loan",outstanding:0,emi:5000,remainingMonths:0});
  assert.equal(applicantSummary(a).obligations,15000);
});
test("multiple applicants aggregate income, deductions and obligations correctly", () => {
  const a = createApplicant("a",true), b = createApplicant("b",true); b.incomes[0].amount = 60000; b.deductions = 5000;
  const r = calculateEligibility([a,b], DEFAULT_SETTINGS);
  assert.equal(r.totals.gross,160000); assert.equal(r.totals.eligible,155000); assert.equal(r.totals.obligations,20000); assert.equal(r.capacity,57500);
});
test("deductions never create negative applicant eligible income or offset others", () => {
  const a = createApplicant("a",true), b = createApplicant("b",true); a.deductions = 200000;
  const r = calculateEligibility([a,b],DEFAULT_SETTINGS); assert.equal(r.totals.eligible,100000);
});
test("LTV uses the configured valuation rule", () => {
  const values = { agreement:8000000, market:10000000, bank:9000000 };
  assert.deepEqual(ltvLimit(values,"lowest",80),{applicable:8000000,limit:6400000});
  assert.equal(ltvLimit(values,"bank",80).limit,7200000); assert.equal(ltvLimit(values,"market",80).limit,8000000);
  assert.equal(ltvLimit(values,"agreement",75).limit,6000000);
});
test("missing required valuations produce no loan rather than overstating LTV", () => {
  assert.equal(ltvLimit({agreement:0,market:100,bank:100},"lowest",80).limit,0);
  assert.equal(ltvLimit({agreement:0,market:100,bank:100},"bank",80).limit,80);
});
test("invalid and out-of-range LTV is bounded safely", () => {
  assert.equal(ltvLimit({agreement:100,market:100,bank:100},"lowest",150).limit,100);
  assert.equal(ltvLimit({agreement:100,market:100,bank:100},"lowest",-10).limit,0);
  assert.equal(ltvLimit({agreement:NaN,market:100,bank:100},"lowest",80).limit,0);
});
test("income-constrained principal respects both caps and FOIR", () => {
  const r = calculateEligibility([createApplicant("a",true)],DEFAULT_SETTINGS);
  assert.equal(r.limitingFactor,"Income capacity"); assert.ok(r.principal <= r.incomeLimit); assert.ok(r.principal <= r.property.limit); assert.ok(r.foir <= DEFAULT_SETTINGS.foir + 1e-9);
  near(r.repayment,r.principal+r.interest);
});
test("property-constrained principal uses the smaller LTV amount", () => {
  const r = calculateEligibility([createApplicant("a",true)],{...DEFAULT_SETTINGS,agreement:1000000});
  assert.equal(r.principal,800000); assert.equal(r.limitingFactor,"Property valuation"); assert.ok(r.emi < r.capacity);
});
test("unsecured products use income capacity without property valuation cap", () => {
  const applicant = createApplicant("a", true);
  const settings = { ...DEFAULT_SETTINGS, agreement: 1000000, market: 1000000, bank: 1000000 };
  const secured = calculateEligibility([applicant], settings, { propertySecured: true });
  const unsecured = calculateEligibility([applicant], settings, { propertySecured: false });
  assert.equal(secured.principal, 800000);
  near(unsecured.principal, unsecured.incomeLimit);
  assert.equal(unsecured.limitingFactor, "Income capacity");
});
test("zero-interest household eligibility and repayment are consistent", () => {
  const r = calculateEligibility([createApplicant("a",true)],{...DEFAULT_SETTINGS,interestRate:0,tenureYears:10});
  assert.equal(r.principal,4800000); assert.equal(r.emi,40000); assert.equal(r.interest,0); assert.equal(r.repayment,4800000);
});
test("zero income, no applicants and zero tenure cannot yield eligibility", () => {
  for (const r of [calculateEligibility([],DEFAULT_SETTINGS),calculateEligibility([createApplicant("a")],DEFAULT_SETTINGS),calculateEligibility([createApplicant("a",true)],{...DEFAULT_SETTINGS,tenureYears:0})]) {
    assert.equal(r.principal,0); assert.equal(r.emi,0); assert.equal(r.interest,0);
  }
});
test("money rounding and Indian currency grouping", () => {
  assert.equal(roundMoney(1.005),1.01); assert.equal(roundMoney(123.456),123.46); assert.equal(roundMoney(NaN),0);
  assert.equal(currency(1234567),"₹12,34,567");
});
