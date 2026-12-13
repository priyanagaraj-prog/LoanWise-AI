# LoanWise AI

Build a complete, functional and responsive dashboard for our project:

AI BASED LOAN APPROVAL EXPERT SYSTEM

IMPORTANT:
Our AI/ML model is ALREADY TRAINED. Do NOT train a new model, do NOT create a dummy ML model, and do NOT generate fake prediction results.

We only need a professional dashboard and working frontend integration for our existing AI loan approval model.

Use the uploaded CSV dataset as the actual project dataset.

Dataset columns:

Loan_ID

Gender

Married

Dependents

Education

Self_Employed

ApplicantIncome

CoapplicantIncome

LoanAmount

Loan_Amount_Term

Credit_History

Property_Area

Loan_Status

The target column is:
Loan_Status

Where:

Y = Approved

N = Rejected

1. LANDING PAGE

Create a professional landing page for:

AI Based Loan Approval Expert System

Subtitle:

Smart and Automated Loan Approval Decision Support System

Include:

Project title

Short description

“Check Loan Eligibility” button

“View Dashboard” button

Professional banking/fintech design

Modern animations

Responsive design

When the user clicks Check Loan Eligibility, navigate to the Loan Prediction page.

When the user clicks View Dashboard, navigate to the Dashboard.

2. DASHBOARD

Create a fully functional analytics dashboard using the ACTUAL uploaded CSV DATA.

Do NOT use dummy numbers.

Read the dataset and calculate the values dynamically.

Display these KPI cards:

Total Applications

Count the total number of records in the dataset.

Approved Loans

Count records where:
Loan_Status = Y

Rejected Loans

Count records where:
Loan_Status = N

Approval Rate

Calculate:

Approved Loans / Total Applications × 100

Average Applicant Income

Calculate from:
ApplicantIncome

Average Loan Amount

Calculate from:
LoanAmount

Dashboard Charts

Create interactive charts using the actual dataset.

Loan Approval Distribution

Donut/Pie chart:

Approved

Rejected

Approval by Credit History

Compare:

Credit History = 1

Credit History = 0

Show Approved vs Rejected.

Approval by Property Area

Compare:

Urban

Semiurban

Rural

Approval by Education

Compare:

Graduate

Not Graduate

Income vs Loan Amount

Scatter chart using:

X-axis = ApplicantIncome

Y-axis = LoanAmount

Gender-wise Approval

Compare Male/Female approval and rejection.

All charts must update from the actual dataset.

Dashboard Filters

Add interactive filters:

Gender

Education

Property Area

Credit History

Loan Status

When a filter is selected, the KPI cards and charts should update dynamically based on the filtered dataset.

Add:
Reset Filters

button.

3. LOAN PREDICTION PAGE

Create a professional loan application form.

The form should collect exactly the input features required by our existing trained AI model:

Personal Information

Gender

Married

Dependents

Education

Self Employed

Financial Information

Applicant Income

Coapplicant Income

Loan Amount

Loan Amount Term

Credit Information

Credit History

Property Information

Property Area

Add a large:

PREDICT LOAN APPROVAL

button.

VERY IMPORTANT — EXISTING AI MODEL

Our AI model has already been trained separately.

Do NOT train another model.

Do NOT replace the existing model.

Do NOT hard-code:
“Approved”
or
“Rejected”.

When the user submits the form:

Form → Existing AI Model/API → Prediction → Display Result

Connect the frontend to our existing model/API.

Create a clean API integration layer so we can provide the existing model API endpoint.

Expected prediction response can be handled in this format:

{
"prediction": "Y",
"confidence": 0.92
}

or

{
"prediction": "N",
"confidence": 0.84
}

The frontend must support the actual response returned by our existing model.

PREDICTION RESULT

After prediction, show a large result card.

If prediction is Y:

LOAN APPROVED

Show:

Approval status

Model confidence/probability

Applicant Income

Loan Amount

Credit History

Property Area

If prediction is N:

LOAN REJECTED

Show:

Rejection status

Model confidence/probability

Applicant Income

Loan Amount

Credit History

Property Area

Add a:

Try Another Application

button.

DATASET REQUIREMENT

The uploaded CSV must actually be used.

Do not create sample data.

Do not create fake statistics.

Do not hard-code dashboard numbers.

All dashboard calculations and charts must be generated from the uploaded dataset.

The dashboard should work correctly with the dataset records.

UI DESIGN

Use a modern professional banking dashboard design.

Style:

Navy/dark blue

White/light background

Professional cards

Clean typography

Modern charts

Rounded corners

Subtle shadows

Responsive layout

Use green for approved status and red for rejected status.

Create a clean sidebar/navigation:

Home

Dashboard

Loan Prediction

Keep the project simple. Do NOT add unnecessary pages such as Model Training, Applicants Management, Loan History, etc.

FINAL REQUIREMENT

The final working flow must be:

Landing Page
↓
Dashboard
↓
Loan Prediction Form
↓
Existing Trained AI Model
↓
Actual Loan Approval Prediction
↓
Prediction Result

The main goal is to create a working dashboard for our already-trained AI-based loan approval model, using the uploaded dataset for real-time dashboard analytics.

Do not train a new AI model.
Do not use dummy data.
Do not use fake prediction results.
Make the dashboard functional and ready to connect to our existing trained model/API.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3cd667e1-f24a-4787-9bc0-627d40517aef).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


---

## Update: Guided Loan Eligibility Checker (applicant details added)

The `/predict` page is now a 5-step flow:

1. **Applicant** – Full name, Aadhaar number, PAN, designation
2. **Personal** – Gender, Married, Dependents, Education, Self Employed
3. **Financial** – Applicant/Coapplicant income, Loan amount, Loan term
4. **Credit & Property** – Credit history, Property area
5. **Review** – masked summary, consent checkbox, `PREDICT LOAN APPROVAL`

**The model is unchanged.** Only the original 11 features are sent to `VITE_LOAN_MODEL_API_URL`
(see `toModelPayload()` in `src/routes/predict.tsx`). Name, Aadhaar, PAN and designation are
kept in browser memory only, are never sent to the model, and are shown masked
(`XXXX XXXX 1234`, `ABC••••••F`) on the review and result screens.

Validation lives in `src/lib/applicant.ts` (Aadhaar: 12 digits, not starting with 0/1;
PAN: `ABCDE1234F` pattern with valid holder-type letter). Set `ENFORCE_AADHAAR_CHECKSUM = true`
there to also enforce the Verhoeff checksum for real Aadhaar numbers.


---

## AIES 2.0 – AI-Based Loan Recommendation System

New journey (`/recommend`): **Home → Applicant role → Details → AI analysis → Recommended loans**, plus an
**EMI calculator** (`/emi`). The earlier Loan Approval Check (`/predict`) and Dashboard are unchanged.

| Part | Location |
| --- | --- |
| Recommendation engine (rules-based, independent of the model) | `src/lib/aies/engine.ts`, `catalogue.ts` |
| Random Forest wrapper (optional, never fabricates a result) | `src/lib/aies/model-check.ts`, `model-input.ts` |
| EMI and funding-gap maths | `src/lib/aies/emi.ts` |
| Validation / profile building | `src/lib/aies/validation.ts`, `profile.ts` |
| Journey state | `src/lib/aies/store.ts` |
| Screens | `src/components/aies/*`, `src/routes/recommend.tsx`, `src/routes/emi.tsx`, `src/routes/index.tsx` |
| Tests | `tests/aies.test.ts` (run `npm test`) |

Environment: copy `.env.example` to `.env` and set `VITE_LOAN_MODEL_API_URL` (optional – without it the
recommendations still work and the optional model check reports "not configured").

Catalogue honesty rules: `official_reference` entries contain only facts checked against an official source
(with `source` and `lastVerified`); everything unverified is `null` and shown as "needs confirmation from the
lender". `sample` entries are clearly labelled demo data. No interest rates or lender rules are invented.
