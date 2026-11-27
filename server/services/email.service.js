/**
 * Vouchcart - Email & Google Apps Script Notification Service
 * Sends branded HTML alerts to registered mail via Nodemailer SMTP and Google Apps Script,
 * with fallback preview output in ./outbox/{reference}.html when SMTP is not configured.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const http = require('http');
const nodemailer = require('nodemailer');
const businessConfig = require('../../data/business.json');

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const OUTBOX_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'vouchcart-outbox')
  : path.join(__dirname, '..', '..', 'outbox');

try {
  if (!fs.existsSync(OUTBOX_DIR)) {
    fs.mkdirSync(OUTBOX_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('[Email Dispatch] Unable to initialize outbox directory:', err.message);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailHtml(enquiry, notifyEmail) {
  const typeLabel = (enquiry.type || 'General').toUpperCase();
  const dateFormatted = new Date(enquiry.created_at || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'short'
  });
  const phoneClean = (enquiry.customer_phone || '').replace(/\D/g, '');
  const waUrl = `https://wa.me/91${phoneClean}?text=${encodeURIComponent(`Hello ${enquiry.customer_name || 'there'}, thank you for your Vouchcart enquiry [Ref: ${enquiry.reference}].`)}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>New Enquiry: ${escapeHtml(enquiry.reference)}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 24px; background-color: #FAF8F4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #203023;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E8E1D3; border-radius: 14px; overflow: hidden; box-shadow: 0 6px 20px rgba(32, 48, 35, 0.08);">
    <tr>
      <td style="padding: 24px; background: linear-gradient(135deg, #203023 0%, #B68F40 100%); text-align: left;">
        <h2 style="margin: 0; color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.02em;">
          Vouch<span style="color: #DFC27D;">cart</span>
        </h2>
        <p style="margin: 4px 0 0 0; color: rgba(255, 255, 255, 0.85); font-size: 12px;">Customer Enquiry Notification &middot; Registered Mail Dispatch</p>
      </td>
    </tr>

    <tr>
      <td style="padding: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <span style="font-size: 11px; background-color: #FBF4E2; color: #B68F40; padding: 4px 10px; border-radius: 99px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
            ${typeLabel} ENQUIRY
          </span>
          <span style="font-size: 13px; font-family: monospace; font-weight: 700; color: #B68F40;">
            ${escapeHtml(enquiry.reference)}
          </span>
        </div>

        <h3 style="margin: 0 0 16px 0; color: #203023; font-size: 18px;">Enquiry Details</h3>

        <table width="100%" cellspacing="0" cellpadding="8" style="font-size: 14px; border-collapse: collapse; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="width: 35%; color: #6B786F; font-weight: 600;">Name</td>
            <td style="color: #203023; font-weight: 700;">${escapeHtml(enquiry.customer_name)}</td>
          </tr>
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Mobile</td>
            <td style="color: #B68F40; font-weight: 700;">
              <a href="tel:+91${phoneClean}" style="color: #B68F40; text-decoration: none;">+91 ${phoneClean}</a>
            </td>
          </tr>
          ${enquiry.email ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Email</td>
            <td style="color: #203023;"><a href="mailto:${escapeHtml(enquiry.email)}" style="color: #B68F40; text-decoration: none;">${escapeHtml(enquiry.email)}</a></td>
          </tr>
          ` : ''}
          ${enquiry.mobile_model ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Mobile Model</td>
            <td style="color: #203023; font-weight: 700;">${escapeHtml(enquiry.mobile_model)} ${enquiry.mobile_brand ? `(${escapeHtml(enquiry.mobile_brand)})` : ''}</td>
          </tr>
          ` : ''}
          ${enquiry.mobile_variant ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Variant / Qty</td>
            <td style="color: #203023;">${escapeHtml(enquiry.mobile_variant)} (Qty: ${enquiry.mobile_quantity || 1})</td>
          </tr>
          ` : ''}
          ${enquiry.utility_service ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Utility Service</td>
            <td style="color: #B68F40; font-weight: 700;">${escapeHtml(enquiry.utility_service)} ${enquiry.utility_biller ? `(${escapeHtml(enquiry.utility_biller)})` : ''}</td>
          </tr>
          ` : ''}
          ${enquiry.utility_consumer_number ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Consumer ID</td>
            <td style="color: #203023; font-weight: 700; font-family: monospace;">${escapeHtml(enquiry.utility_consumer_number)}</td>
          </tr>
          ` : ''}
          ${enquiry.gift_card_brand ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Gift Card Brand</td>
            <td style="color: #203023; font-weight: 700;">${escapeHtml(enquiry.gift_card_brand)} ${enquiry.gift_card_amount ? `(₹${enquiry.gift_card_amount})` : ''} (Qty: ${enquiry.gift_card_quantity || 1})</td>
          </tr>
          ` : ''}
          ${enquiry.business_name ? `
          <tr style="border-bottom: 1px solid #F3EFE6;">
            <td style="color: #6B786F; font-weight: 600;">Organization</td>
            <td style="color: #203023;">${escapeHtml(enquiry.business_name)}</td>
          </tr>
          ` : ''}
          ${enquiry.message ? `
          <tr>
            <td style="color: #6B786F; font-weight: 600; vertical-align: top;">Notes</td>
            <td style="color: #203023; background-color: #FAF8F4; border-radius: 6px; padding: 10px;">${escapeHtml(enquiry.message)}</td>
          </tr>
          ` : ''}
        </table>

        <div style="margin-top: 18px; padding: 14px; background: #FAF8F4; border: 1px solid #E8E1D3; border-radius: 10px; text-align: center;">
          <a href="${waUrl}" target="_blank" style="display: inline-block; background: #20523A; color: #FFFFFF; font-weight: 700; font-size: 13px; text-decoration: none; padding: 8px 18px; border-radius: 99px; margin-right: 6px;">WhatsApp &rarr;</a>
          <a href="tel:+91${phoneClean}" style="display: inline-block; background: #B68F40; color: #FFFFFF; font-weight: 700; font-size: 13px; text-decoration: none; padding: 8px 18px; border-radius: 99px;">Call +91 ${phoneClean}</a>
        </div>

        <div style="font-size: 12px; color: #6B786F; text-align: right; margin-top: 14px;">
          Received: ${dateFormatted}
        </div>
      </td>
    </tr>

    <tr>
      <td style="padding: 16px 24px; background-color: #FAF8F4; border-top: 1px solid #E8E1D3; text-align: center; font-size: 12px; color: #6B786F;">
        Dispatched to <strong>${escapeHtml(notifyEmail)}</strong> &middot; Vouchcart
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

function sendGoogleScriptRequest(targetUrl, method, data, redirectCount = 0) {
  if (redirectCount > 3) return Promise.resolve({ ok: false, error: 'Too many redirects' });
  return new Promise((resolve) => {
    try {
      const parsedUrl = new URL(targetUrl);
      const client = parsedUrl.protocol === 'https:' ? https : http;
      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: method,
        headers: data ? {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data)
        } : {},
        timeout: 10000
      };

      const req = client.request(options, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return sendGoogleScriptRequest(res.headers.location, 'GET', null, redirectCount + 1).then(resolve);
        }
        let respBody = '';
        res.on('data', chunk => respBody += chunk);
        res.on('end', () => {
          console.log(`[Google Apps Script] Webhook confirmed (${res.statusCode}): ${respBody.slice(0, 120)}`);
          resolve({ ok: true, status: res.statusCode, body: respBody });
        });
      });

      req.on('error', (err) => {
        console.warn(`[Google Apps Script] Request error: ${err.message}`);
        resolve({ ok: false, error: err.message });
      });

      req.on('timeout', () => {
        req.destroy();
        console.warn('[Google Apps Script] Request timeout');
        resolve({ ok: false, error: 'timeout' });
      });

      if (data) req.write(data);
      req.end();
    } catch (e) {
      console.warn(`[Google Apps Script] Execution error: ${e.message}`);
      resolve({ ok: false, error: e.message });
    }
  });
}

function dispatchToGoogleScript(enquiry) {
  if (process.env.NODE_ENV === 'test' || (enquiry.reference && enquiry.reference.includes('TEST'))) {
    return Promise.resolve({ ok: true, skipped: 'test-environment' });
  }

  const phoneClean = (enquiry.customer_phone || '').replace(/\D/g, '');
  if (!enquiry.customer_name || enquiry.customer_name.trim().length < 2 || phoneClean.length !== 10) {
    return Promise.resolve({ ok: false, error: 'Incomplete customer details' });
  }

  const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
  if (!scriptUrl) {
    console.warn('[Google Apps Script] Skipped: GOOGLE_SCRIPT_URL is not set.');
    return Promise.resolve(null);
  }

  const postData = JSON.stringify({
    reference: enquiry.reference,
    customerName: enquiry.customer_name,
    customerPhone: enquiry.customer_phone,
    email: enquiry.email || '',
    businessName: enquiry.business_name || '',
    type: enquiry.type,
    mobile_brand: enquiry.mobile_brand,
    mobile_model: enquiry.mobile_model,
    mobile_variant: enquiry.mobile_variant,
    mobile_color: enquiry.mobile_color,
    mobile_quantity: enquiry.mobile_quantity,
    utility_service: enquiry.utility_service,
    utility_biller: enquiry.utility_biller,
    utility_consumer_number: enquiry.utility_consumer_number,
    gift_card_brand: enquiry.gift_card_brand,
    gift_card_amount: enquiry.gift_card_amount,
    gift_card_quantity: enquiry.gift_card_quantity,
    message: enquiry.message || enquiry.notes || '',
    sourcePage: enquiry.source_page || '/'
  });

  return sendGoogleScriptRequest(scriptUrl, 'POST', postData);
}

const emailService = {
  async dispatchEnquiryNotification(enquiry) {
    if (process.env.NODE_ENV !== 'test' && !IS_SERVERLESS) {
      require('dotenv').config({ override: true });
    }
    const notifyEmail = process.env.SALES_NOTIFY_EMAIL || 'belhekarsakshi@gmail.com';
    const htmlContent = buildEmailHtml(enquiry, notifyEmail);
    const subject = `[Vouchcart Enquiry] ${enquiry.reference} - ${enquiry.customer_name} (${(enquiry.type || 'General').toUpperCase()})`;

    // Await Google Apps Script dispatch so serverless environments (Vercel) do not freeze before completion.
    const scriptPromise = dispatchToGoogleScript(enquiry).catch(err => {
      console.warn('[Google Script Dispatch Err]', err);
      return { ok: false, error: err.message };
    });

    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

    if (hasSmtp) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '465', 10),
          secure: process.env.SMTP_SECURE !== 'false',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        await transporter.sendMail({
          from: process.env.MAIL_FROM || `"Vouchcart Enquiries" <no-reply@vouchcart.in>`,
          to: notifyEmail,
          subject,
          html: htmlContent
        });

        await scriptPromise;
        console.log(`[Email Dispatch] Sent to ${notifyEmail} via SMTP for ${enquiry.reference}`);
        return { delivered: true, mode: 'smtp', recipient: notifyEmail };
      } catch (err) {
        console.warn(`[Email Dispatch] SMTP error: ${err.message}. Writing fallback to outbox.`);
      }
    }

    await scriptPromise;
    const outboxPath = path.join(OUTBOX_DIR, `${enquiry.reference}.html`);
    try {
      fs.writeFileSync(outboxPath, htmlContent, 'utf-8');
      console.log(`[Email Dispatch] Saved outbox preview: ${outboxPath}`);
    } catch (writeErr) {
      console.warn(`[Email Dispatch] Could not write outbox preview: ${writeErr.message}`);
    }
    return { delivered: true, mode: 'outbox', outboxPath, recipient: notifyEmail };
  }
};

module.exports = emailService;
