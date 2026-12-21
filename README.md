# Javi Finanz Advisors · Loan Eligibility Calculator

A responsive Next.js App Router dashboard for https://calculator.javi.co.in. No backend or database. EmailJS is used in the browser to email a summary before printing, when configured and explicitly approved by the user.

## Local development

Use Node.js 22 LTS or newer supported by the installed Next.js version, with npm.

```sh
npm install
npm run dev
```

Open http://localhost:3000.

```sh
npm test
npm run lint
npm run build
npm run start
```

The production build uses Webpack for compatibility with hosting environments that provide Next.js WebAssembly compiler bindings only. The development server retains the existing Tailwind CSS v4 Turbopack integration.

## Features and calculation policy

- Main applicant and multiple co-applicants; independently editable income sources, deductions and loans.
- Salary, business, professional, rental, pension and other income. Monthly/yearly amounts and 0–100% inclusion per source.
- Gross income is before inclusion and deductions. Eligible income is included monthly income minus deductions, floored at zero per applicant. Individual net income is gross less deductions and existing EMIs, floored at zero.
- Available proposed EMI = max(0, eligible household monthly income × FOIR percentage − existing monthly EMIs).
- Income-based principal uses the inverse of the standard monthly reducing-balance EMI formula. Annual nominal rate is divided by 12; zero interest is explicitly supported.
- LTV limit = applicable valuation × LTV percentage. Valuation can be the lowest of agreement/market/bank values, or any one selected value. Every value needed by the selected rule must be positive. Missing required values yield zero eligibility.
- Final principal is the smaller of income-based and LTV-based limits, rounded down to paise. EMI and totals retain full precision internally; amounts display in Indian rupees rounded to whole rupees. Actual lender schedules can differ through instalment rounding.
- All entered existing EMIs count, even if balance/remaining tenure is zero. These fields are descriptive and never automatically exempt an obligation.
- FOIR = (existing EMI + estimated proposed EMI) / eligible monthly income × 100. Without eligible income the UI identifies FOIR as not applicable.
- Rate, tenure, income inclusion, FOIR, LTV and valuation rule are user assumptions, not any bank’s policy. CIBIL is informational; date of birth is used for the calculator's 18–70 age check and maturity-based tenure cap.
- The first screen contains clearly labelled illustrative figures. “Start blank” clears financial entries. Reset also restores illustrative loan preference defaults.
- Figures exclude insurance, fees, stamp duty, taxes, moratorium and rate changes. There is no loan approval decision.

## Privacy and usage

Edits live in React memory in the current page and are not saved to an application database. Before printing, the user must explicitly consent to sending the main applicant's name, contact email and phone, all applicant dates of birth and CIBIL scores, existing EMI details, and the estimate to the fixed recipient `Info@javi.co.in` through EmailJS. Name, contact email, and a phone number with 7–15 digits are required to send. PAN is not collected or emailed. EmailJS and the recipient may process and retain the email. Printing starts only after the email service confirms success. Refreshing restores the opening illustration; no personal entries are placed in URLs. “Print summary” opens the email-consent step before the browser print dialog; choose Save as PDF if required.

### Configure email-before-print

1. Create an EmailJS service connected to the Google Workspace mailbox `Info@javi.co.in` (or use Google's SMTP server `smtp.gmail.com` with the Workspace mailbox credentials and Google's required app-password/authentication setup). Do not use Hostinger's SMTP settings just because the website is hosted there. Set the template's **To Email** directly to `Info@javi.co.in`; do not accept a recipient address from user input.
2. Add these template variables to the email body: `{{loan_type}}`, `{{contact_name}}`, `{{contact_email}}`, `{{contact_phone}}`, `{{estimated_loan_amount}}`, `{{estimated_monthly_emi}}`, `{{interest_rate}}`, `{{tenure_years}}`, `{{existing_emi_total}}`, `{{applicants}}`, and `{{sent_at}}`.
3. Configure `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, and `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` in Hostinger's app environment settings. These are browser-visible EmailJS identifiers, not private server credentials. Set them before building/redeploying because Next.js embeds `NEXT_PUBLIC_` values into the client bundle.
4. Restrict the EmailJS service to the calculator's production domain and configure its sending limits. Never put an EmailJS private key or SMTP password in a `NEXT_PUBLIC_` variable.
5. If the variables are missing or EmailJS rejects a send, the user sees an error and the calculator does not open the print dialog.

## Project structure

- `app/`: server entry, metadata and responsive/print styles.
- `components/`: interactive dashboard, applicant form, reusable native controls, SVG/CSS charts.
- `lib/calculations/`: pure financial functions, independent from React.
- `types/`, `constants/`: domain models and editable illustrative defaults.
- `tests/`: Node built-in financial tests.
- `scripts/run-tests.mjs`: compile utilities using the existing TypeScript dependency, then run Node’s test runner. No testing framework.

## Deploy to Hostinger managed Next.js hosting

1. Create a GitHub repository and push this project, including the generated package-lock.json. Do not commit node_modules, .next, .test-build or personal financial information.
2. In Hostinger hPanel, add a **managed Node.js / Next.js web app**, connect the GitHub repository and select the desired deployment branch. A static-only shared hosting plan is insufficient for `next start`.
3. Select Node.js 22 LTS (or a newer supported LTS), framework Next.js, project root `/`, dependency command `npm ci`, build command `npm run build`, and start command `npm run start`. Use the host-assigned PORT environment variable; Next.js honors it automatically.
4. Configure the three EmailJS public identifiers above in Hostinger before the build. No application backend or database is used. Set NODE_ENV=production if the platform does not do so automatically.
5. Add `calculator.javi.co.in` as the custom domain. Configure the DNS target shown by Hostinger for the app; remove conflicting records only after checking existing services. Enable the platform SSL certificate and HTTPS redirect.
6. Deploy, then verify the domain, HTTPS, applicant add/remove, income edits, mobile view, zero-interest calculations and printing. Keep automatic deployment enabled for the chosen GitHub branch.

This project has not been published by the development task. Account access, hosting plan configuration and DNS are deployment prerequisites.

## Validation

Run tests, lint and the production build before deploying. The test suite covers EMI/inverse EMI, tiny/zero rates, invalid inputs, monthly/yearly conversion, multiple applicants and loans, six income types, FOIR, valuation rules, missing valuations, limiting factors, financial rounding and repayment consistency.


## Windows mapped-drive development

The npm scripts call the installed Node entry points directly. This also works on NAS shares that block npm's .bin directory. Dependency installation and production builds can be much slower on a network drive; for faster development, use a local checkout. The production build was verified in a local validation copy of these sources, with calculation tests and lint also verified directly in the mapped-drive workspace.
