# Stop & Watch

A local-first React application with time, calendar, and health-tracking tools.
The frontend uses Vite; a local Python service stores data in SQLite and handles
blood sugar PDF imports.

## Project structure

- `src/app`: application shell, routing, theme, navigation, and global styles.
- `src/features`: each tool's pages, components, and feature-specific logic.
- `src/shared`: reusable components, data storage, and utilities.
- `public`: static icons and ringtones.
- `scripts`: the local Python API and PDF reader.
- `desktop`: Electron entry point; `.github/workflows` contains the Windows build.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0` and npm
- Python 3.10 or later, with pip

## Setup and run locally

From the project directory, install dependencies:

```powershell
npm ci
py -m pip install -r requirements.txt
```

Start the API and frontend in separate terminals:

```powershell
npm run dev:api
```

```powershell
npm run dev
```

Open the localhost URL printed by Vite. Both processes must remain running:
the frontend uses the Vite development server's `/api` proxy to reach the
Python service at `127.0.0.1:8765`.

Check the project before uploading:

```powershell
npm run lint
npm run build
```

`npm run build` produces frontend files in `dist`. The Vite preview server does
not proxy the API, and a static frontend alone cannot access the database.
Do not expose the development API to a network: it has no authentication and
contains personal data.

## Windows desktop build

The GitHub Actions **Windows desktop build** workflow runs on pushes to `main`,
pull requests, and manual dispatch. Download the `stop-and-watch-windows`
artifact from the workflow run and extract it to get the portable `.exe`.
It bundles the frontend and Python API; Python and Node.js are not required to
run it. The executable is unsigned, so Windows may display a security warning.

To build locally on Windows, use Python 3.13 and the Node.js version above:

```powershell
python -m pip install -r requirements-desktop.txt
npm ci
npm run desktop:package
```

The executable is written to `release`. The desktop app uses the same
`%USERPROFILE%\.stopwatch\stopwatch.sqlite3` database as the local web app.
It starts its bundled service on a loopback-only port with a per-launch token;
the service is stopped when the app exits. Local browser storage is separate
from Electron, so migrate any browser-only legacy data using the web app first.
The portable executable requires write access to the user's profile directory.

## Uploading to GitHub

PDFs, CSVs, SQLite databases, environment files, dependencies, and build
outputs are excluded by `.gitignore`. The optional extracted blood sugar CSV
is local data, not a required project dependency; a fresh installation starts
with an empty log. Keep backups outside the repository and review all files
and staged changes for personal data and secrets before publishing. Ignore
rules do not remove files already tracked by Git.

After installing Git, create an **empty** GitHub repository, then run these
commands in the project directory, replacing the URL with your repository URL:

```powershell
git init
git add .
git status
git diff --cached --stat
git diff --cached
git commit -m "Initial commit"
git branch -M main
$repoUrl = 'https://github.com/YOUR-USER/YOUR-REPO.git'
git remote add origin $repoUrl
git push -u origin main
```

Stop before committing or pushing if the staged changes contain data that
should not be shared. This procedure is for a new repository; if the GitHub
repository already contains commits, reconcile its history before pushing.
GitHub's browser upload and ordinary ZIP archives do not apply `.gitignore`;
do not upload the project folder that way without manually excluding the
private and generated files.

## Timer and stopwatch

The timer and stopwatch keep running while navigating between pages. Active or
configured tools appear in a compact bottom-right display with controls to
pause, resume, stop, record a lap, or reset without reopening the full tool page.

## Alarms

Alarms are saved in the local SQLite database and can be named, assigned a time,
repeated on selected weekdays, enabled or disabled, and given a ringtone. They
show an in-app alert and ring while the app is open; browser audio may require
clicking **Play ringtone** if playback is blocked. Alarms do not run while the
app is closed.

## Blood sugar log

The blood sugar page imports Dcont PDF logs through a local Python API. Install its
dependency once:

```powershell
py -m pip install -r requirements.txt
```

Start both processes in separate terminals:

```powershell
npm run dev:api
```

```powershell
npm run dev
```

The page imports readings from a selected PDF, allows readings to be added,
edited, and deleted, and stores them in SQLite. Each record includes its date,
time, and weekday. PDF times are inferred from the reading's position on the
chart's time axis. The PDF is processed locally and its temporary copy is
deleted. Use **Download CSV** to export the current data. The API listens only
on `127.0.0.1`; its port can be changed with
`py scripts\local_server.py --port 8765` and the Vite proxy target in
`vite.config.ts`.

## Calorie log

The calorie page searches foods by name or UPC/EAN barcode using the Open Food
Facts public API. Name search also includes foods already saved in this
browser. Barcodes can be entered or scanned with the camera; camera scanning
requires browser permission and a secure context
(HTTPS or localhost). Camera focus mode and manual focus distance controls are
available when supported by the camera and browser. Calories are normalized per
100 g and calculated for the amount entered. Catalogue foods found by barcode
or name search keep their source nutrition read-only; only amount, date, and
time can be changed. Manually entered foods remain fully editable. The daily
summary shows calories, protein, carbs, fat, fibre, and sugar, with a partial
data indicator when some foods do not provide a nutrient value. Foods can be
grouped by meal and date, edited, and deleted. The food log is saved in SQLite.
Only product-name or barcode searches are sent to Open Food Facts; saved log
entries stay local. Searches require internet access, and product coverage can
vary.

## Blood pressure log

The blood pressure page is for manual entry. Each reading stores systolic and
diastolic pressure in mmHg, an optional pulse in bpm, and its date and time.
Readings are saved in the local SQLite database and shown newest first. Entries
can be edited or deleted; no file upload is used.

## Calendar events

Calendar events are saved in the local SQLite database. Events can be all-day
or timed, and can include a description, an event alarm, a ringtone, and any
number of reminders. Click an event to edit it; right-click an event to edit or
delete it, or right-click a date or time slot to create an event. Timed events
appear as time-positioned blocks in the day and week schedules. New timed
events start at the current local time and default to one hour long. Reminders
are optional; **Add reminder** defaults to 30 minutes before the event, and
reminders move with the event when its start changes.

Event alarms and reminders display an in-app alert and play the selected
ringtone while the app is open. An all-day event alarm rings at 09:00 on its
start date. Browser audio may require clicking **Play ringtone** if playback is
blocked. Alarms do not run while the app is closed.

Calendar events can be assigned colored tags. **Blood pressure**, **Meal**, and
**Blood sugar** are available by default; custom tags can be added as needed.
Click a tag to show or hide its events, or right-click it to edit its label and
color. The color editor includes a custom hue wheel, saturation and brightness
controls, and a hex value field. Tag definitions and visibility are saved in
SQLite.

Blood pressure and blood sugar readings are also shown on their recorded dates
in the calendar, with timed readings positioned in day and week views. Blood
pressure and blood sugar readings come from the local SQLite database. Their
calendar tag toggles control whether those readings appear.

## Local data storage

The local Python API stores app records and preferences in
`%USERPROFILE%\.stopwatch\stopwatch.sqlite3` (typically
`C:\Users\<you>\.stopwatch\stopwatch.sqlite3`). SQLite is provided by Python's
standard library. Run `npm run dev:api` and `npm run dev` in separate terminals.
On first startup, browser data is imported once from each browser origin and
the previous blood-sugar CSV is imported into SQLite. The old CSV is left in
place as a backup; browser copies are removed only after a successful import.
Keep a separate backup of the SQLite database. The theme and navigation
preferences are stored there too.

