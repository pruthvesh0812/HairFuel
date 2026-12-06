# HairFuel

A personal hair-nutrition tracker. Answer a few questions (age, sex, size, activity, diet, allergies, hair concerns) and it sets daily targets for protein, iron, zinc, vitamin D, B12, biotin, vitamin C, A, E and omega-3. Log what you eat and see how close you are.

Works offline on your phone (installable as an app). Optionally syncs to **one tab of a Google Sheet** you own.

## Use it
Open the GitHub Pages link of this repo, then on your phone choose **Add to Home Screen** (iPhone: Share → Add to Home Screen; Android: menu → Install app).

## Save your data to Google Sheets (one-time, ~3 minutes)
1. Create a new Google Sheet (any name).
2. **Extensions → Apps Script**. Delete the sample code and paste the contents of [`apps-script/Code.gs`](apps-script/Code.gs).
3. On the line `const SECRET = '...'` replace the text with a long random phrase only you know. Save.
4. **Deploy → New deployment → Select type: Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, approve the permissions, and copy the **Web app URL** (ends in `/exec`).
5. In the app: **Profile → Google Sheet sync**, paste the URL and your secret, tap **Save & sync**.

The script creates a tab called **HairFuel**: one row per food you log (with the nutrients for that portion) plus one `profile` row. The URL and secret are stored only on your device, never in this repo.

If you change the script later, use **Deploy → Manage deployments → Edit → New version**.

## Notes
- Targets follow approximate ICMR-NIN and NIH reference values; food values are typical per-serving estimates. Not medical advice.
- Sudden, patchy or heavy hair loss needs a doctor or dermatologist.
