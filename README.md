# Surveylytics

**Survey Data Analysis & Management System** — Turning Responses into Insights.

Student: **Oladaye Daniel oluwatomisin** · Matric: **22110591155**

An undergraduate SIWES application for analyzing existing survey responses. It does not create surveys or collect responses.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. `npm run build` creates the production `dist/` folder. `npm test` verifies parsing, statistics, quality checks, and Excel worksheets.

## Supabase setup and accounts

1. New project: run `supabase/schema.sql` in the SQL Editor. Existing installation: run `supabase/migrations/20261128_account_ownership.sql` instead.
2. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`. Never use a service-role key.
3. In Supabase Authentication, enable the Email provider. Set your deployed origin as **Site URL** and allow these redirect URLs:
   - `http://127.0.0.1:5173/sign-in`
   - `http://127.0.0.1:5173/reset-password`
   - Your Netlify URL followed by `/sign-in` and `/reset-password`
   - Add the equivalent localhost URLs if you use localhost.
4. Restart Vite, create an account, and follow the confirmation email if email confirmation is enabled. Use Forgot password to request a reset email.

Sign-in is required for the workspace. There is no local demo bypass. Accounts use Supabase Auth; passwords are never stored in application tables. The sidebar displays the current account and includes Sign out. Password reset links open a dedicated new-password page, including after a refresh. Expired links offer a fresh reset request.

## Account ownership

Each analysis has a `user_id`. The migration removes the former shared anonymous policy, revokes anonymous table access, and adds authenticated owner-only policies for read, create, update, and delete. Both row checks prevent ownership reassignment. Client requests also filter by the signed-in user. Switching accounts unmounts the previous workspace and clears its displayed data.

Old unowned database rows are preserved but hidden from all accounts. They are not automatically claimed by whoever signs in first. A trusted administrator can assign specific old rows to a verified account UUID in the SQL Editor. Earlier browser-only demo records are not imported automatically.

Live database policy enforcement and email delivery must be verified after running the migration and configuring redirect URLs. Test with two accounts: each should see only its own projects, and unauthenticated API access must be denied. Supabase email rate limits and mail delivery settings also apply. For a public deployment, configure your project's email delivery settings as appropriate.

## GitHub and Netlify deployment

The deployment target is **Netlify**, with source stored in **GitHub**.

1. Complete Supabase setup above. Run the account-ownership migration and configure the authentication redirect URLs.
2. Push this source folder and `package-lock.json` to the chosen GitHub repository. Local `.env` files, `node_modules`, `dist`, and provider metadata are ignored.
3. In Netlify, import that GitHub repository. `netlify.toml` sets Node 22, `npm run build`, the `dist` publish directory, and the SPA fallback.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Netlify **build** environment variables before deploying. These are browser-visible project settings; never enter a service-role key. Optionally set `VITE_MAX_FILE_MB` (default 10).
5. Deploy, then create a fictional test analysis on the deployed URL. Refresh and reopen it, edit its details, and delete it. Confirm the changes in the Supabase table.

Vite embeds these settings at build time. Changing a Netlify environment variable requires a new build/deploy. Netlify does not automatically import your local `.env.local` file. See [Netlify's Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/) and [build environment variable documentation](https://docs.netlify.com/build/configure-builds/environment-variables/).

## Usage

Create a named analysis, upload a CSV/XLSX/XLS file with a header row, select an Excel worksheet if needed, preview the records, and review detected types and exclusions. Analyze & save persists the project only after the storage operation succeeds. Open projects from Dashboard or My Analyses. Search/sort, rename, edit descriptions, or delete with confirmation. The original file binary is not retained: the parsed JSON dataset and filename are stored together, so deleting the project leaves no separate file objects.


## Statistics and integrity

- Numeric: valid count, mean, median, repeated mode(s), min, max, range, and **sample** standard deviation (undefined for one response). More than 12 unique numbers use up to ten equal-width bins.
- Categorical/boolean: frequency and percentage of nonmissing responses. Conservative yes/no and true/false normalization applies only to computed counts.
- Recognized five-point text Likert scales use logical order; ambiguous scales remain categorical. No ordinal averages are assumed.
- ISO date and obvious identifier columns default to exclusion. Review exclusions, especially numeric IDs without descriptive headers. Original values remain stored.
- Cross-tabs show complete-pair counts and percentages of all complete pairs. No causal or inferential claims are generated.
- Missing cells, exact duplicate rows, blank rows, duplicate headers, and ragged rows are reported. Fully blank rows are skipped with a warning. Empty columns and duplicate headers remain intact with unique internal IDs. Mixed data remains categorical. Original data is never cleaned silently.

Limits: configurable upload size (`VITE_MAX_FILE_MB`, default 10 MB), 20,000 rows, 150 columns, and 4 MB of serialized dataset JSON. Oversized datasets are rejected with guidance, never truncated. Data preview paginates ten matching records at a time. Frequency charts display at most 15 categories; the full distribution remains in Variables and printed reports. Large category distributions can make reports long.

CSV export preserves column order and protects spreadsheet formula cells. Export report opens the browser print dialog; choose Save as PDF. The print layout includes dataset metadata, descriptive statistics, complete frequency tables, insights, and student identification. It does not rely on screenshots of charts.

## Project layout

`src/App.tsx`: layout, dashboard, library, import wizard, analysis views and dialogs. `src/lib/`: parser, statistics, storage adapter and exports. `src/types.ts`: shared data types. `src/styles.css`: Tailwind integration and responsive/print styles. `supabase/schema.sql`: schema, indexes, RLS and update trigger.

Optional dataset replacement, Pearson correlation, seven-point custom scales, and original binary file storage are not implemented in this version.
