# How to Set Up Google Apps Script for Vouchcart Enquiries

This replaces the previous `balaji-mobile` script with a dedicated **Vouchcart** Google Sheet and Apps Script webhook that logs all website enquiries and emails alerts to **`belhekarsakshi@gmail.com`** (the default enquiry mail ID).

## Step 1: Create a New Vouchcart Google Sheet
1. Open [Google Sheets](https://sheets.new) in your browser (signed into the Google account you want to receive/send alerts from, e.g. `belhekarsakshi@gmail.com`).
2. Name the spreadsheet: **`Vouchcart Enquiries`**.

## Step 2: Open Apps Script & Paste Code
1. In the Google Sheet toolbar, click **Extensions** > **Apps Script**.
2. Delete any default `function myFunction() {}` code in `Code.gs`.
3. Copy the entire contents of [`Code.gs`](./Code.gs) and paste it into the editor.
4. Confirm line 21 has:
   ```javascript
   var RECIPIENT_EMAIL = "belhekarsakshi@gmail.com";
   ```
5. Rename the Apps Script project (top left) to **`Vouchcart Enquiry Script`** and press **`Ctrl + S`** to save.

## Step 3: Authorize & Run Verification Test
1. In the toolbar dropdown next to **Debug**, select **`testEmail`**.
2. Click **Run**.
3. When prompted for permissions:
   - Click **Review permissions** -> select your Google account.
   - If you see *"Google hasn't verified this app"*, click **Advanced** > **Go to Vouchcart Enquiry Script (unsafe)** > **Allow**.
4. Confirm in Execution Log that it succeeded and check **`belhekarsakshi@gmail.com`** for the `[Vouchcart] Google Apps Script Mail Dispatch Verified` email. Also verify that an **`Enquiries`** tab with headers was created in your Google Sheet.

## Step 4: Deploy as a New Web App
1. Click **Deploy** (top right) > **New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Configure:
   - **Description:** `Vouchcart Enquiry Webhook v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy** and copy the generated **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## Step 5: Connect the New URL to Vouchcart `.env`
1. Open `.env` in the Vouchcart project root.
2. Uncomment `GOOGLE_SCRIPT_URL` and paste your new Vouchcart Web App URL:
   ```env
   PORT=3000
   NODE_ENV=development
   SALES_NOTIFY_EMAIL=belhekarsakshi@gmail.com
   GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_NEW_VOUCHCART_DEPLOYMENT_ID/exec
   ```
3. Restart your local dev server (`npm run dev` or `node server/server.js`) so `.env` reloads.
4. Submit a test enquiry on `http://localhost:3000/contact` or any mobile/gift card modal and verify it appears in the **`Vouchcart Enquiries`** Google Sheet and arrives in **`belhekarsakshi@gmail.com`**.
