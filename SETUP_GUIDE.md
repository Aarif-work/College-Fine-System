# College Late Entry Fine System Setup Guide

Follow these steps to deploy your backend and connect it to the frontend.

## 1. Google Sheets Setup
1. Create a new Google Sheet. Rename it to **"College Fine System"**.
2. Create **two sheets (tabs)** fast:
   - **Sheet 1 Name:** `late_entries`
   - **Sheet 2 Name:** `settings`

### Sheet 1: `late_entries`
   - In Row 1, add these headers exactly:
     `ID` | `Roll No` | `Name` | `Department` | `Year` | `Date` | `Fee` | `Timestamp`

### Sheet 2: `settings`
   - In Cell **A1**: Type `Fine Amount`
   - In Cell **A2**: Type `50` (or your desired fine amount)

---

## 2. Google Apps Script Setup
1. In your Google Sheet, click **Extensions** > **Apps Script**.
2. Delete any code in the editor and **paste the entire content of `Code.gs`** (provided in your project folder).
3. Click the disk icon to **Save** (Name it "Fine System Backend").

---

## 3. Deploy as Web App
1. Click the blue **Deploy** button > **New deployment**.
2. Click the gear icon (Select type) > **Web app**.
3. Fill in these details:
   - **Description:** `v1`
   - **Execute as:** `Me` (your email)
   - **Who has access:** `Anyone` (Crucial for the app to work)
4. Click **Deploy**.
5. **Authorize Access:**
   - Click "Review permissions".
   - Choose your account.
   - Click "Advanced" > "Go to Fine System Backend (unsafe)" (it is safe, it's your code).
   - Click "Allow".
6. Copy the **Web App URL** (ends in `/exec`).

---

## 4. Connect Frontend
1. Open the `index.html` file in your browser.
2. Login with the default admin credentials:
   - **Email:** `admin@college.edu`
   - **Password:** `admin123`
3. A popup will ask for the **API URL**. Paste the URL you copied in Step 3.
4. Click **Save & Continue**.

You are now ready to add fines!

---

## Troubleshooting
- **CORS Errors / Network Error:** Ensure you deployed as **"Who has access: Anyone"**.
- **Data not saving:** Ensure Sheet names are exactly `late_entries` and `settings`.
