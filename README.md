# student_reg: KIPI careers and candidate registration

Company careers site for Kannan Infra Projects (KIPIPL), with current openings, a page for each job, and an application form at the end of the start page (`/#register`).

React + Vite website, Google Apps Script backend, Google Sheets database, private Google Drive resume storage.

## 1. Set up the backend (Google)

Use a company Google account, not a personal one. That account owns all candidate data.

1. Open https://script.google.com and create a new project named `KIPI Careers`.
2. Replace the contents of `Code.gs` with `apps-script/Code.gs`.
3. In Project Settings, tick "Show appsscript.json", then replace that file with `apps-script/appsscript.json`.
4. Select the function `setup` and press Run. Approve the permissions. The log shows links to the new spreadsheet and resume folder.
5. Press Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Copy the URL ending in `/exec`.

"Anyone" lets candidates submit the form. It does not give access to the spreadsheet or the resumes. If "Anyone" is missing, your Google Workspace admin has restricted it.

When you change `Code.gs` later: Deploy > Manage deployments > Edit > Version: New version. This keeps the same URL.

### Admin page

`https://carrers.kipipl.com/admin` shows every application, with search, resume download and an Excel file.

1. In Apps Script open Project Settings > Script properties and add `ADMIN_PASSWORD`. The user name is `admin`; add `ADMIN_ID` to use another one.
2. Deploy `Code.gs` as a new version and log in once. The first login replaces the password with a scrambled copy and deletes `ADMIN_PASSWORD`.
3. To change the password, add `ADMIN_PASSWORD` again. That also logs everybody out.

Never put the password in this repository or in a `VITE_` variable: both can be read by others. Eight wrong tries pause the login for 15 minutes, for everybody. A login ends after one hour without use, or when the tab is closed.

### When applications are not saved

In the Apps Script editor choose `testSave` and press Run. The log says whether saving works, or shows the exact error. It removes its own test entry. The website also shows an error code: `SERVER` (Apps Script failed: run `testSave`), `ADDRESS` (wrong `VITE_API_URL`, or access is not Anyone), `BLOCKED` (an ad blocker or no connection) or `TIMEOUT`.

### Open the applications in Excel

Every application is saved in the spreadsheet at once. To get an Excel file, use File > Download > Microsoft Excel (.xlsx), or the "Download as Excel" link that `setup` shows. Each click gives the newest data. The Excel file is a copy: change the Application Status in the spreadsheet, not in the copy.

## 2. Give HR access

Share the spreadsheet and the resume folder with each HR person by email. Keep General access on **Restricted** for both.

## 3. Turn on bot protection (do this before going live)

1. In Cloudflare, create a free Turnstile widget for `careers.kipipl.com`.
2. Put the **secret key** in Apps Script > Project Settings > Script properties, named `TURNSTILE_SECRET`.
3. Put the **site key** in Vercel as `VITE_TURNSTILE_SITE_KEY`.

Set both or neither. With only the secret set, every registration is refused.

## 4. Run on your computer

    npm install
    cp .env.example .env      # paste the /exec URL into VITE_API_URL
    npm run dev
    npm test                  # tests, no Google account needed

To see it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the Network address it prints.

## 5. Publish on Vercel

1. Push this folder to a private GitHub repository and import it in Vercel (framework: Vite).
2. The backend URL is in `src/config.js`. `VITE_API_URL` is only needed to use another one. Add it (and the Turnstile site key) under Environment Variables, and redeploy after changing either.
3. In Settings > Domains add `careers.kipipl.com`. Vercel shows a CNAME record. Add it where the kipipl.com DNS is managed.

## 6. Check before sharing the link

- Register once with a PDF and once with a DOCX.
- Confirm one row in Candidates, one row per qualification in Education, one row per job in Experience, and that the resume link opens for HR.
- Open the resume link in a private browser window. It must ask for sign-in.
- Delete the test rows and files.

## Start page pictures and drawings

- The photo behind the title is `src/images/plant.webp`. To use another one, replace that file with a landscape photo at least 1600 pixels wide and keep the name. Its description is in `src/Home.jsx`.
- The four people are drawn in code in `src/art/People.jsx`, and the card pictures and icons in `src/art/Scenes.jsx`, so they stay sharp at every size.

## Page size

Large screens show the whole site bigger, up to 140% on screens 1820 pixels or wider. Change the `--zoom` values at the top of `src/styles.css`.

## PIN code check

Every address is compared with the India Post list for its PIN code, on any device and without the Google connection. The PIN code must exist, the state and city must fit it, and the town or the area must fit it. The data is in `src/data/pins` (October 2025). To update it, download a newer list and run `tools/build_pins.py`.

Every new PIN code fills in the state, city and town, and replaces the ones that do not fit it. The Area box then becomes a list of its places, with a choice for typing one that is not listed. The credit that the data licence asks for is in `public/credits.txt`.

## Get location

The button does something useful on every device:

1. **Position and Google connected:** the full address is filled in and compared, as described below.
2. **Position but no Google connection:** the closest PIN code is filled in, and the candidate can choose another one nearby (`src/data/positions.json`). A typed PIN code more than 25 km away counts as different.
3. **No exact position** (many computers, or location blocked): a search box finds the town or village (`src/data/places`, built by `tools/build_pins.py`), or takes a PIN code, and fills in the address. Villages are included for the southern states, and towns for all of India.

Browsers give a position only on https and on localhost, so test phones on the deployed site and not on the Wi-Fi address.

With Google connected, the button finds where the candidate is and compares it with the typed address (`src/lib/matchPlace.js`). City, town, state and PIN code must be the same. Small spelling differences and old names (Trichy, Tiruchirappalli) are accepted. The area is compared as a help only, and the street is not compared. If they differ, the candidate must correct the address or tick "I am not there right now".

The result is saved in the **Location Check** column: `Matched`, `Different` (they said they are away), `PIN code matched` (no GPS, but the address fits its PIN code) or `Not checked`. It comes from the candidate's browser, so treat it as a help and not as proof.

The button reads the phone's GPS position once. `Code.gs` turns it into an address with Google's Maps service, with no API key. The position is not written to the spreadsheet. It works on https and on localhost only, and needs the candidate's permission. Google allows about 1,000 lookups a day on a free account, so `MAX_LOOKUPS_PER_DAY` stops at 900.

## Job openings

HR manages openings in the **Jobs** tab of the spreadsheet. No code change is needed.

- `Status` must be `Open` for a job to appear. Use `Draft` or `Closed` to hide it. `setup` adds the first opening, the GETs role for any stream.
- `Job ID` uses letters, numbers and hyphens, and must be different for each job.
- `Department` can be empty. If it matches one of the site's department names, the form selects it for the candidate, who can still change it.
- Put each responsibility and qualification on its own line inside the cell (Alt+Enter, or Option+Enter on a Mac).
- A job disappears by itself after its `Last Date` (YYYY-MM-DD).

With no open jobs, the site invites candidates to register their profile.

Until `VITE_API_URL` is set, the site shows the first opening from `src/content.js` and the form tells candidates that applications are not open yet. It never shows a success message unless the application was saved.

If you ran `setup` with an earlier version of `Code.gs`, delete the `SHEET_ID` script property and run `setup` again, because the columns have changed.

## Company text and photos

All company text is in `src/content.js` and all photos are in `src/images`. The facts and photos come from www.kipipl.com.

**HR must confirm before launch:** the `HIRING` steps, `GET_JOB` and the first opening.

## Filling the form from a resume

When a candidate uploads a PDF or DOCX, `src/lib/readResume.js` reads its text in the browser and `src/lib/parseResume.js` looks for the name, contact details, address, education, skills and experience. No AI service is used and nothing is sent anywhere at this point.

It only fills empty fields, marks them "From your resume", and never replaces what the candidate typed. Scanned resumes and old .doc files cannot be read, so those candidates type their details. Unusual layouts may give missing or wrong values, which is why the candidate checks every field.

## Registration rules

- One registration per mobile number and per email address. Both are checked by the backend, so they cannot be bypassed in the browser. To let someone register again, delete their row in Candidates and their rows in Education.
- Names use letters only. Mobile numbers must be valid 10-digit Indian numbers. Education years and experience must fit the date of birth.
- The same education record cannot be added twice.
- Resumes must be real PDF, DOC or DOCX files, up to 5 MB.

These checks catch wrong formats. They do not prove that a phone number or email belongs to the person. That needs an OTP, which is not included.

## Rules you can change

`CONFIG` in `Code.gs`: minimum age 18, resume limit 5 MB, 10 education records, 500 registrations a day. If you change age, file size, record limit or any option list, change `src/config.js` too. `npm test` tells you if they differ.
