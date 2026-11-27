/**
 * ============================================================================
 * VOUCHCART - Google Apps Script Enquiry Processor & Email Notifier
 * ============================================================================
 *
 * Registered Notification Email: belhekarsakshi@gmail.com
 * Brand: Vouchcart
 *
 * This script runs in Google Apps Script (connected to a Google Sheet):
 * 1. Receives enquiry submissions from the Vouchcart website:
 *    - Mobile Phone Enquiries (Apple, Samsung, OnePlus, Oppo, Realme, Redmi, Vivo)
 *    - Brand Gift Card Enquiries
 *    - Utility Service Enquiries
 *    - General / Contact Form Enquiries
 * 2. Appends each enquiry as a structured row in the "Enquiries" tab.
 * 3. Sends a formatted Vouchcart HTML email directly to RECIPIENT_EMAIL.
 * 4. Provides 1-click reply buttons: Call, WhatsApp, and Reply via Email.
 */

// --- CONFIGURATION ---
var RECIPIENT_EMAIL = "belhekarsakshi@gmail.com";
var BRAND_NAME = "Vouchcart";
var SHEET_TAB_NAME = "Enquiries";

/**
 * Run this once in Apps Script editor to verify Sheet & MailApp permissions.
 */
function testEmail() {
  Logger.log("Testing email authorization for: " + RECIPIENT_EMAIL);

  var sheet = getOrCreateSheet();
  Logger.log("Google Sheet verified: " + sheet.getName());

  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    subject: "[" + BRAND_NAME + "] Google Apps Script Mail Dispatch Verified",
    body: "Your Vouchcart Google Apps Script is authorized and sending enquiry notifications to " + RECIPIENT_EMAIL + ".\n\nDeploy as Web App (Execute as: Me, Who has access: Anyone) and set GOOGLE_SCRIPT_URL in .env.",
    name: BRAND_NAME + " Enquiries"
  });

  Logger.log("Verification email sent to: " + RECIPIENT_EMAIL);
}

/**
 * Handle HTTP POST requests from the Vouchcart backend / website
 */
function doPost(e) {
  try {
    var data = {};

    if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (jsonErr) {
        if (e.parameter) {
          data = e.parameter;
        } else {
          data = parseQueryString(e.postData.contents);
        }
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    // Anti-spam honeypot check
    if (data.honeypot && String(data.honeypot).trim() !== "") {
      return jsonResponse({
        ok: true,
        reference: "VC-SPAM-FILTERED",
        message: "Submission filtered."
      });
    }

    var now = new Date();
    var istDateStr = Utilities.formatDate(now, "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
    var year = Utilities.formatDate(now, "Asia/Kolkata", "yyyy");

    var sheet = getOrCreateSheet();
    var lastRow = sheet.getLastRow();
    var seqNumber = ("0000" + Math.max(1, lastRow)).slice(-4);
    var reference = data.reference || ("VC-" + year + "-" + seqNumber);

    var customerName = cleanText(data.customerName || data.fullName || (cleanText(data.firstName) + " " + cleanText(data.lastName)).trim() || "Customer");
    var customerPhone = cleanText(data.customerPhone || data.mobile || "").replace(/\D/g, "");
    var email = cleanText(data.email || "");
    var businessName = cleanText(data.businessName || data.shopName || "");
    var enquiryType = cleanText(data.type || data.enquiryType || "general").toUpperCase();
    var sourcePage = cleanText(data.sourcePage || "/");
    var message = cleanText(data.message || data.notes || "");

    // Mobile Handsets
    var mobileBrand = cleanText(data.mobile_brand || data.brand || "");
    var mobileModel = cleanText(data.mobile_model || data.model || (enquiryType === "MOBILE" ? data.itemTitle : "") || "");
    var mobileVariant = cleanText(data.mobile_variant || data.variant || data.storage || "");
    var mobileColor = cleanText(data.mobile_color || data.color || "");
    var mobileQuantity = cleanText(data.mobile_quantity || data.quantity || (enquiryType === "MOBILE" ? "1" : ""));

    // Utility Services
    var utilityService = cleanText(data.utility_service || data.serviceTitle || (enquiryType === "UTILITY" ? (data.itemTitle || "Utility Service") : ""));
    var utilityBiller = cleanText(data.utility_biller || data.biller || (enquiryType === "UTILITY" ? data.brand : "") || "");
    var utilityConsumerNumber = cleanText(data.utility_consumer_number || data.consumerNumber || "");

    // Gift Cards
    var giftCardBrand = cleanText(data.gift_card_brand || data.giftCardBrand || (enquiryType === "VOUCHER" || enquiryType === "GIFTCARD" ? (data.brand || data.itemTitle || "") : ""));
    var giftCardAmount = cleanText(data.gift_card_amount || data.amount || data.denomination || "");
    var giftCardQuantity = cleanText(data.gift_card_quantity || data.quantity || (enquiryType === "VOUCHER" || enquiryType === "GIFTCARD" ? "1" : ""));

    var itemTitle = mobileModel || utilityService || giftCardBrand || cleanText(data.itemTitle || "Vouchcart Enquiry");

    sheet.appendRow([
      reference,
      istDateStr,
      enquiryType,
      customerName,
      customerPhone,
      email,
      businessName,
      itemTitle,
      mobileBrand,
      mobileModel,
      mobileVariant,
      mobileColor,
      mobileQuantity,
      utilityService,
      utilityBiller,
      utilityConsumerNumber,
      giftCardBrand,
      giftCardAmount,
      giftCardQuantity,
      message,
      sourcePage,
      "New"
    ]);

    sendEmailAlert({
      reference: reference,
      istDateStr: istDateStr,
      enquiryType: enquiryType,
      customerName: customerName,
      customerPhone: customerPhone,
      email: email,
      businessName: businessName,
      itemTitle: itemTitle,
      mobileBrand: mobileBrand,
      mobileModel: mobileModel,
      mobileVariant: mobileVariant,
      mobileColor: mobileColor,
      mobileQuantity: mobileQuantity,
      utilityService: utilityService,
      utilityBiller: utilityBiller,
      utilityConsumerNumber: utilityConsumerNumber,
      giftCardBrand: giftCardBrand,
      giftCardAmount: giftCardAmount,
      giftCardQuantity: giftCardQuantity,
      message: message,
      sourcePage: sourcePage
    });

    return jsonResponse({
      ok: true,
      success: true,
      reference: reference,
      message: "Enquiry logged and sent to " + RECIPIENT_EMAIL
    });

  } catch (error) {
    Logger.log("Error in doPost: " + error.toString());
    return jsonResponse({
      ok: false,
      success: false,
      error: error.toString()
    });
  }
}

/**
 * Handle HTTP GET (health check)
 */
function doGet(e) {
  return jsonResponse({
    ok: true,
    service: "Vouchcart Google Apps Script Enquiry Webhook",
    recipient: RECIPIENT_EMAIL,
    brand: BRAND_NAME,
    status: "active",
    timestamp: new Date().toISOString()
  });
}

/**
 * Sends Vouchcart HTML notification email to RECIPIENT_EMAIL
 */
function sendEmailAlert(d) {
  var subject = "[" + BRAND_NAME + " Enquiry] " + d.enquiryType + " - " + d.itemTitle + " - " + d.customerName + " (" + d.reference + ")";

  var phoneClean = d.customerPhone.replace(/[^0-9]/g, "");
  var callUrl = "tel:+91" + phoneClean;
  var waUrl = "https://wa.me/91" + phoneClean + "?text=" + encodeURIComponent("Hello " + d.customerName + ", thank you for your Vouchcart enquiry regarding " + d.itemTitle + " [Ref: " + d.reference + "].");
  var replyMailUrl = d.email ? ("mailto:" + d.email + "?subject=" + encodeURIComponent("Re: Your Vouchcart Enquiry [" + d.reference + "]")) : "";

  var mobileRows = "";
  if (d.mobileModel || d.mobileBrand) {
    mobileRows =
      '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600; width: 35%;">Mobile Model</td><td style="padding: 9px 12px; color: #203023; font-weight: 700;">' + escapeHtml(d.mobileModel || 'Not specified') + (d.mobileBrand ? ' (' + escapeHtml(d.mobileBrand) + ')' : '') + '</td></tr>' +
      (d.mobileVariant ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Variant</td><td style="padding: 9px 12px; color: #203023; font-weight: 600;">' + escapeHtml(d.mobileVariant) + '</td></tr>' : '') +
      (d.mobileQuantity ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Quantity</td><td style="padding: 9px 12px; color: #203023; font-weight: 700;">' + escapeHtml(d.mobileQuantity) + ' Unit(s)</td></tr>' : '');
  }

  var utilityRows = "";
  if (d.utilityService || d.utilityConsumerNumber) {
    utilityRows =
      '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600; width: 35%;">Utility Service</td><td style="padding: 9px 12px; color: #B68F40; font-weight: 700;">' + escapeHtml(d.utilityService || 'Utility Service') + '</td></tr>' +
      (d.utilityBiller ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Provider</td><td style="padding: 9px 12px; color: #203023; font-weight: 600;">' + escapeHtml(d.utilityBiller) + '</td></tr>' : '') +
      (d.utilityConsumerNumber ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Consumer ID</td><td style="padding: 9px 12px; color: #203023; font-weight: 700; font-family: monospace;">' + escapeHtml(d.utilityConsumerNumber) + '</td></tr>' : '');
  }

  var giftCardRows = "";
  if (d.giftCardBrand || d.giftCardAmount) {
    giftCardRows =
      '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600; width: 35%;">Gift Card Brand</td><td style="padding: 9px 12px; color: #203023; font-weight: 700;">' + escapeHtml(d.giftCardBrand) + '</td></tr>' +
      (d.giftCardAmount ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Denomination</td><td style="padding: 9px 12px; color: #B68F40; font-weight: 700;">₹' + escapeHtml(d.giftCardAmount) + '</td></tr>' : '') +
      (d.giftCardQuantity ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Quantity</td><td style="padding: 9px 12px; color: #203023;">' + escapeHtml(d.giftCardQuantity) + '</td></tr>' : '');
  }

  var messageRow = d.message ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600; vertical-align: top;">Notes</td><td style="padding: 10px 12px; color: #203023; background: #FAF8F4; border-radius: 6px;">' + escapeHtml(d.message) + '</td></tr>' : '';
  var businessRow = d.businessName ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Organization</td><td style="padding: 9px 12px; color: #203023; font-weight: 600;">' + escapeHtml(d.businessName) + '</td></tr>' : '';

  var htmlBody =
    '<!DOCTYPE html>' +
    '<html><head><meta charset="utf-8"></head>' +
    '<body style="margin: 0; padding: 20px; background-color: #FAF8F4; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Arial, sans-serif; color: #203023; line-height: 1.5;">' +
      '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 620px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E8E1D3; overflow: hidden; box-shadow: 0 10px 30px rgba(32, 48, 35, 0.08);">' +
        '<tr>' +
          '<td style="background: linear-gradient(135deg, #203023 0%, #B68F40 100%); padding: 26px 30px; color: #FFFFFF;">' +
            '<table width="100%" border="0" cellpadding="0" cellspacing="0">' +
              '<tr>' +
                '<td>' +
                  '<div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.9; margin-bottom: 4px;">' + BRAND_NAME + ' &middot; Enquiry Alert</div>' +
                  '<h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #FFFFFF;">New Website Enquiry</h1>' +
                '</td>' +
                '<td align="right">' +
                  '<div style="background: rgba(255, 255, 255, 0.18); border-radius: 999px; padding: 6px 14px; font-size: 13px; font-weight: 700; letter-spacing: 0.5px;">' + d.reference + '</div>' +
                '</td>' +
              '</tr>' +
            '</table>' +
          '</td>' +
        '</tr>' +

        '<tr>' +
          '<td style="padding: 26px 30px;">' +
            '<div style="background: #FBF4E2; border-left: 4px solid #B68F40; padding: 12px 16px; border-radius: 0 8px 8px 0; margin-bottom: 22px;">' +
              '<p style="margin: 0; font-size: 13.5px; color: #3D4D42;">' +
                'Received on <strong>' + d.istDateStr + ' IST</strong> &middot; Category: <strong style="color: #B68F40;">' + d.enquiryType + '</strong>' +
              '</p>' +
            '</div>' +

            '<h3 style="font-size: 13px; color: #B68F40; text-transform: uppercase; letter-spacing: 0.6px; margin: 18px 0 10px; border-bottom: 2px solid #F3EFE6; padding-bottom: 6px;">1. Contact Details</h3>' +
            '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 14px; border-collapse: collapse; margin-bottom: 18px;">' +
              '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600; width: 35%;">Name</td><td style="padding: 9px 12px; color: #203023; font-weight: 700;">' + escapeHtml(d.customerName) + '</td></tr>' +
              '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Mobile</td><td style="padding: 9px 12px; color: #203023; font-weight: 700;"><a href="' + callUrl + '" style="color: #B68F40; text-decoration: none;">+91 ' + escapeHtml(d.customerPhone) + '</a></td></tr>' +
              (d.email ? '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Email</td><td style="padding: 9px 12px; color: #203023;"><a href="mailto:' + escapeHtml(d.email) + '" style="color: #B68F40; text-decoration: none;">' + escapeHtml(d.email) + '</a></td></tr>' : '') +
              businessRow +
            '</table>' +

            '<h3 style="font-size: 13px; color: #B68F40; text-transform: uppercase; letter-spacing: 0.6px; margin: 18px 0 10px; border-bottom: 2px solid #F3EFE6; padding-bottom: 6px;">2. Enquiry Details</h3>' +
            '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 14px; border-collapse: collapse;">' +
              '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600; width: 35%;">Requested Item</td><td style="padding: 9px 12px; color: #B68F40; font-weight: 700;">' + escapeHtml(d.itemTitle) + '</td></tr>' +
              mobileRows +
              utilityRows +
              giftCardRows +
              messageRow +
              '<tr><td style="padding: 9px 12px; color: #6B786F; font-weight: 600;">Source Page</td><td style="padding: 9px 12px; color: #6B786F;">' + escapeHtml(d.sourcePage) + '</td></tr>' +
            '</table>' +

            '<div style="margin-top: 26px; padding: 18px; background: #FAF8F4; border: 1px solid #E8E1D3; border-radius: 12px; text-align: center;">' +
              '<div style="font-size: 11px; text-transform: uppercase; color: #6B786F; font-weight: 700; letter-spacing: 0.8px; margin-bottom: 12px;">Quick Follow-up</div>' +
              '<a href="' + waUrl + '" target="_blank" style="display: inline-block; background: #20523A; color: #FFFFFF; font-weight: 700; font-size: 13.5px; text-decoration: none; padding: 10px 20px; border-radius: 999px; margin-right: 8px; margin-bottom: 8px;">WhatsApp &rarr;</a>' +
              '<a href="' + callUrl + '" style="display: inline-block; background: #B68F40; color: #FFFFFF; font-weight: 700; font-size: 13.5px; text-decoration: none; padding: 10px 20px; border-radius: 999px; margin-right: 8px; margin-bottom: 8px;">Call +91 ' + escapeHtml(d.customerPhone) + '</a>' +
              (replyMailUrl ? '<a href="' + replyMailUrl + '" style="display: inline-block; background: #FFFFFF; color: #203023; border: 1px solid #D4C7AE; font-weight: 600; font-size: 13.5px; text-decoration: none; padding: 9px 18px; border-radius: 999px;">Reply Email</a>' : '') +
            '</div>' +
          '</td>' +
        '</tr>' +

        '<tr>' +
          '<td style="background: #203023; color: #E8E1D3; padding: 18px 26px; text-align: center; font-size: 12px;">' +
            '<p style="margin: 0 0 4px;">Logged to Google Sheet and delivered to <strong>' + RECIPIENT_EMAIL + '</strong>.</p>' +
            '<p style="margin: 0; color: #C3A463;">' + BRAND_NAME + ' &middot; Information &amp; Enquiry Portal</p>' +
          '</td>' +
        '</tr>' +
      '</table>' +
    '</body></html>';

  var plainBody =
    "[" + BRAND_NAME + "] NEW ENQUIRY\n" +
    "Reference: " + d.reference + "\n" +
    "Timestamp: " + d.istDateStr + " IST\n" +
    "Category: " + d.enquiryType + "\n\n" +
    "--- CONTACT DETAILS ---\n" +
    "Name: " + d.customerName + "\n" +
    "Mobile: +91 " + d.customerPhone + "\n" +
    (d.email ? ("Email: " + d.email + "\n") : "") +
    (d.businessName ? ("Organization: " + d.businessName + "\n") : "") +
    "\n--- ENQUIRY DETAILS ---\n" +
    "Item: " + d.itemTitle + "\n" +
    (d.mobileModel ? ("Model: " + d.mobileModel + " (" + d.mobileBrand + ")\nVariant: " + d.mobileVariant + "\nQuantity: " + d.mobileQuantity + "\n") : "") +
    (d.utilityService ? ("Utility: " + d.utilityService + "\nProvider: " + d.utilityBiller + "\nConsumer ID: " + d.utilityConsumerNumber + "\n") : "") +
    (d.giftCardBrand ? ("Gift Card: " + d.giftCardBrand + "\nDenomination: Rs." + d.giftCardAmount + "\nQuantity: " + d.giftCardQuantity + "\n") : "") +
    (d.message ? ("Notes: " + d.message + "\n") : "") +
    "\nWhatsApp: " + waUrl + "\n" +
    "Call: " + callUrl + "\n";

  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    replyTo: d.email || RECIPIENT_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
    name: BRAND_NAME + " Enquiries"
  });
}

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_TAB_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TAB_NAME);
  }

  if (sheet.getLastRow() === 0) {
    var headers = [
      "Reference", "Timestamp (IST)", "Category", "Name", "Mobile (+91)", "Email",
      "Organization", "Requested Item", "Mobile Brand", "Mobile Model", "Variant",
      "Color", "Quantity", "Utility Service", "Provider", "Consumer ID",
      "Gift Card Brand", "Denomination", "Voucher Qty", "Notes", "Source Page", "Status"
    ];
    sheet.appendRow(headers);

    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#203023");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function cleanText(val) {
  if (val === undefined || val === null) return "";
  return String(val).trim();
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseQueryString(str) {
  var out = {};
  if (!str) return out;
  var pairs = str.split("&");
  for (var i = 0; i < pairs.length; i++) {
    var pair = pairs[i].split("=");
    var key = decodeURIComponent(pair[0] || "");
    var val = decodeURIComponent(pair[1] || "");
    if (key) out[key] = val;
  }
  return out;
}
