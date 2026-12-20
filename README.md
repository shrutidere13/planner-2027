# Getting Things Done 2027 · Digital Planner

A private digital planner in the Pink Stripes style: hot-pink striped cover, a deep-green wavy label, cream paper and handwritten entries.

## What's inside

**Private and invite-only:** the first page is a sign-in screen. Only the admin (`adminEmails` in `firebase-config.js`) and the people the admin adds on the **People** page can sign in. Everyone gets their own separate planner, and the Firestore rules in [`firestore.rules`](firestore.rules) make sure nobody can read anyone else's, not even the admin. Search engines are asked not to index the site.

**Cafe hopping:** on the Cafe hopping page the admin sees **Bring in my Cafe Hopping journal**, which copies the cafes (with photos) from the Cafe Hopping app. Press it again any time; cafes already copied are skipped.

The menu is grouped by **when you use each page**. Every page appears once (a sidebar on computers; a menu plus a Today · Week · Month · Meals bar on phones). The Contents page (click the planner name) shows all five sections as colourful cards.

| Section | Pages |
|---|---|
| **01 Before the year starts** | Hello, 2027! (theme of the year + three words) · Letter to future me (sealed until 1 December) · Leave behind, let in (toss old things in the bin, grow a flower for each new one) · All about me · My life rules (non-negotiables + what a beautiful life looks like) · Affirmations & gratitude · Vision board (photo collage sized for a desktop, phone wallpaper, Instagram story or post, or square; saves at that exact size, and on a phone opens the share sheet) · Yearly goals · 27 things for 2027 · Bucket lists · Career plans · Year calendar & dates · Holidays |
| **02 Daily** | Start of the day (Top 3 starred from your tasks, unfinished tasks carried over from earlier days, today's affirmation, hourly schedule, coming up) · End of the day (mood, grateful for, how the day went, daily goals: water / sleep / steps / workout / screen time / reading plus your own from Settings, meals, period tracker check-in, spending) · Cafe hopping · Moments |
| **03 Weekly** | Start of the week (the seven days with their tasks, Top 3 this week, don't forget) · End of the week (the week in numbers, moods day by day, best bits, what was hard, what I learned, next week) · Meal planner (recipe box with calories, protein, carbs, fat, fibre and sugar; drag recipes into breakfast, lunch, snack and dinner; daily totals; "Ate out" entries with calories and what you paid, which goes to spending; calories burned estimated from the steps and workouts you log on End of the day, with net calories; automatic shopping list) |
| **04 Monthly** | January–December, each in two halves: Start of the month (calendar, main focus, top 3 goals, brain dump) and End of the month (mood bloom, body-and-mind heatmap, money, monthly review) · Monthly challenges (first-time experiences, no-spend days, solo dates, 12 books, kindness) · Photo of the month · Wishlist (things to buy; "I bought it" adds the purchase to that month's spending) · Period tracker (cycle ring, calendar with flow and symptoms, predicted periods, fertile window and ovulation, cycle history) · 2027 bingo · Word search |
| **05 At the end of 2027** | My year, wrapped (story slides built from your data) · Highlights · Year in pixels · My 2027 awards · Health & trackers · Finances · People & places · Thank-you letters · 2028 time capsule |

**Cafe hopping:** open the old Cafe Hopping site, click **Export backup**, then in the planner go to Daily → Cafe hopping → **Import Cafe Hopping backup** and pick `cafes.json`. Photos come across too.

**Automatic nutrition:** in a recipe, search for each ingredient (the USDA FoodData Central database), set the amount and unit (g, ml, cup, "1 medium"…) and how many servings it makes. Calories, protein, carbs, fat, fibre and sugar per serving add themselves up. Foods marked "no fibre data" (or similar) have a gap in the database, so pick another match for a full count. Packaged foods (Amul paneer, protein powder…) are most accurate added as **My own food** from the label's per-100 g column. The free API key lives in `firebase-config.js` (`fdcApiKey`).

**Recipe videos:** paste a YouTube link and it plays inside the recipe; Instagram and other links open in a new tab.

**Meal planner on a phone:** tap a recipe, then tap a meal slot (or hold the ⋮ grip and drag).

---

## 1. Create a new Firebase project

1. Go to <https://console.firebase.google.com> → **Create a project** → name it e.g. `planner-2027` → you can turn Google Analytics off → **Create**.
2. **Add a web app:** on the project overview click the **</>** (Web) icon → nickname `planner` → leave "Firebase Hosting" unticked → **Register app**.
3. Firebase shows a `firebaseConfig = { … }` block. Copy its values into [`firebase-config.js`](firebase-config.js), replacing each `PASTE_…` value. The admin email is already set in `adminEmails`.
4. **Turn on Google sign-in:** go to **Build → Authentication → Get started → Sign-in method → Google → Enable**, pick your support email, then **Save**.
5. **Allow your website to sign in:** under **Authentication → Settings → Authorized domains → Add domain**, add `shrutidere13.github.io`.
6. **Create the database:** go to **Build → Firestore Database → Create database**, pick a location close to you (e.g. `asia-south1` Mumbai), and start in **production mode**.
7. **Set the security rules:** under **Firestore → Rules**, replace everything with the contents of [`firestore.rules`](firestore.rules) and click **Publish**. If you ever change the admin email, change it in both `firestore.rules` and `firebase-config.js`.

## Adding people

1. Sign in as the admin and open **People** (bottom of the menu).
2. Type the person's Google email (and a name if you like) and click **Add**.
3. Send them the link. They sign in with that Google account and get their own empty planner.

Removing someone stops them signing in; their planner stays saved, so adding them back gives it back.

## 2. Put it on GitHub Pages (same as the cafe app)

1. On GitHub click **+ → New repository**, name it `planner-2027`, make it **Public**, and click **Create repository**.
2. Upload the files: click **uploading an existing file**, drag in everything in this folder (`index.html`, `style.css`, `theme.css`, `app.js`, `art.js`, `firebase-config.js`, `manifest.webmanifest`, the `.png` icons, the `img` and `modules` folders and `README.md`), then click **Commit changes**.

   Or, with git from this folder:
   ```bash
   git init
   git add .
   git commit -m "Digital planner 2027"
   git branch -M main
   git remote add origin https://github.com/shrutidere13/planner-2027.git
   git push -u origin main
   ```
3. In the repo go to **Settings → Pages**, set Source to **Deploy from a branch**, choose branch **main** and folder **/ (root)**, then click **Save**.
4. After a minute the planner is live at **https://shrutidere13.github.io/planner-2027/**
5. On your phone, open that link and choose **Add to Home Screen**. It opens like an app.

## Try it on this computer

```bash
python -m http.server 8124
```

- <http://localhost:8124/?demo> runs a **demo** that saves only to this browser, so you don't need Firebase.
- <http://localhost:8124> uses real Firebase once `firebase-config.js` is filled in. Sign-in works on localhost by default.

## Tips

- **Settings** () lets you change the cover title, year, week start day (Monday or Sunday), currency, and your daily goals: hide built-in ones you don't track and add your own (tick when done, or count towards a goal).
- **Download a backup** in Settings saves all your pages as a JSON file.
- Photos are resized in the browser before saving, which also strips location data.
