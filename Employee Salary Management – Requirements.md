# Employee Salary Management – Requirements

## 1. Goal

Let the HR Manager of ACME (10,000 employees, several countries) manage salaries in one web app instead of Excel files, and answer "how do we pay people?" in seconds.

**User:** HR Manager (one role, one login). **Success looks like:** any employee found and updated in under 30 seconds, a full file of employees loaded in one go, and every change traceable.

## 2. Scope and features

Five screens: sign-in, dashboard, employees (add, edit, import, export), pay framework and audit trail.

**Employees**

- List with search by name or ID, filters (country, department, level, band status, active or left) and paging. Must stay fast at 10,000 rows.
- Add, view, edit and delete one employee through a form. Each person gets an Org Level, Job Group and Location. Salary is entered as base, bonus and allowances; total pay and a live below, within or above band indicator are calculated automatically. Checks: no negative amounts, valid currency, no duplicate employee ID.
- Delete hides the person (marked as left); history is never lost.
- Bulk import from an Excel file, with a downloadable template. If any row is wrong, nothing is imported and the user gets a list of row numbers and reasons, so the file is fixed once and re-uploaded.
- Export to Excel, either all employees or only what is currently filtered.

**Pay framework (master data)**

- Three separate masters, each with add, edit and delete: **Org Levels** (P1–P5, M1–M2), **Job Groups** (functional roles used to compare against the market) and **Locations** (country, pay multiplier, currency and fixed exchange rate).
- **Pay scales:** minimum, middle and maximum base pay for a Job Group in a Location, with a live preview of the local range.
- Anything in use by employees cannot be deleted. This protects data quality.

**Dashboard (plain language, no jargon)**

- Filters at the top (country, department, level) with Reset. Every number and chart follows them.
- Number cards: headcount, total yearly pay cost, average pay, typical (median) pay, and people below or above band (click to open the filtered list).
- Pay mix (base, bonus, allowances) as a donut chart, and salary spread as a histogram.
- Pay by country, department and level as bar charts; clicking a bar opens the employee list for that group.
- Latest changes table with a link to the full audit trail.
- If time allows: pay inside band (bottom, middle, top third) and total cost of salary changes in the last 30 days.

**Audit trail**

- Every create, edit, delete and import is recorded for employees, pay scales, job groups, org levels and locations: who, when, old → new value.
- Read-only screen with search, filters (record type, action, person, date), sorting, and a history panel showing the full timeline of any selected record. Records cannot be edited or removed.

## 3. Supporting features

- **Login** with work email and password for the HR Manager, so salary data is not open.
- **Currency:** each salary keeps its own currency. Fixed exchange rates convert everything to USD for totals and charts.
- **Sample data** with 10,000 realistic employees, masters and pay scales, for demos and testing.
- **Clear error messages** and confirmation before deleting.

## 4. Out of scope, and why

- **Pricing, AI assistant ( Using MCP) and SSO:** presentation and extras that do not help answer how we pay people; a plain sign-in is enough.
- **Raise cycles and approvals:** a full product on its own; the problem is about managing and understanding pay data, not workflow.
- **Manager and employee logins:** the only user is the HR Manager.
- **Payroll, tax and benefits:** a different problem with legal depth.
- **Live or historical exchange rates:** outside services make numbers shift and tests unreliable. Fixed rates keep results stable.
- **Market pay benchmarks:** requires paid third-party data and does not change how pay is managed today.
- **Pay gap by gender or other groups:** needs careful data and careful reading; better added later than done badly.

## 5. Quality requirements

- Server does the filtering, paging and totals, so the screen never loads 10,000 rows at once.
- Business rules are covered by automated tests: validation, band check, currency totals, import checks and audit entries.
- Salary data is visible only after sign-in, and every change is traceable to a user.

## 6. Assumptions

- One company, one reporting currency (USD), annual pay only: base, bonus and allowances, with total pay calculated. Bands and the band check use base pay; dashboard totals use total pay.
- An employee's band comes from the pay scale for their Org Level, Job Group and Location.
- Excel files follow the provided template.
