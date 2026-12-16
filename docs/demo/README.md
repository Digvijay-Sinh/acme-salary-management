# Product Walkthrough Video Demo

- **Recording**: [`acme-pay-demo.webm`](./acme-pay-demo.webm) (`1440×900`, `57s`, `2.6 MB`, VP9 WebM)
- **Environment Recorded**: Live AWS deployment (`https://acm.digvijaysinh.site`) seeded with **10,000 employees** (`9,582` active, `418` left) across **14 countries** and **12 currencies**.

## Chapters Shown in the Video

1. **Landing & HR Sign-In (`0:00 – 0:11`)**: Marketing overview → HR Manager login (`hr.manager@acme.com`).
2. **Compensation Dashboard (`0:11 – 0:23`)**: Live 10k-scale KPIs (`9,582` headcount, `$1.06B+` yearly pay cost, average, median, out-of-band counts), Pay Mix donut, Salary Spread histogram, Pay by Country/Department/Level bars, India filter + Reset, and drill-down into `/employees?band=below`.
3. **Employee Directory & Atomic Bulk Import (`0:23 – 0:38`)**: Server-side search (`ACM-10001`), pagination, and **Bulk import from Excel** validating an uploaded `.xlsx` with row-level errors (`Row 3: duplicate employeeCode, unknown currencyCode "XYZ", negative basePay -25000`) and **0 rows written** (atomic rollback).
4. **Live Pay Band Check on Add Employee (`0:38 – 0:46`)**: Real-time total yearly pay + dynamic `Below band` → `Within band` → `Above band` check and compa-ratio preview.
5. **Pay Bands & Compensation Masters (`0:46 – 0:51`)**: Org Levels, Job Groups, Locations, and Pay Scales with live **India (`INR · 35%`)** local currency range conversion + scale preview dialog.
6. **Audit Trail & Dark Theme (`0:51 – 0:57`)**: Unified immutable audit log with Record Timeline Inspector (`old → new` diffs) and Soft Bento dark mode toggle on the Dashboard.
