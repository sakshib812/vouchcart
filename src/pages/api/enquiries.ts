import type { APIRoute } from 'astro';
import nodemailer from 'nodemailer';
import business from '../../data/business.json';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const customerName = String(body.customerName || '').trim();
    const phoneClean = String(body.customerPhone || '').replace(/\D/g, '');
    const type = String(body.type || 'general');

    if (customerName.length < 2) {
      return new Response(
        JSON.stringify({ success: false, message: 'Please provide a valid full name.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (phoneClean.length !== 10) {
      return new Response(
        JSON.stringify({ success: false, message: 'Please provide a valid 10-digit mobile number.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const prefixMap: Record<string, string> = {
      mobile: 'VC-MOB',
      utility: 'VC-UTL',
      voucher: 'VC-GC',
      general: 'VC-GEN'
    };
    const prefix = prefixMap[type] || 'VC-REQ';
    const rand = Math.floor(1000 + Math.random() * 9000);
    const reference = `${prefix}-${new Date().getFullYear()}-${rand}`;

    // Optional SMTP dispatch if env vars are configured
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: process.env.NOTIFY_EMAIL || business.email,
        subject: `[${reference}] New Vouchcart Enquiry - ${customerName}`,
        text: `Reference: ${reference}\nName: ${customerName}\nPhone: ${phoneClean}\nType: ${type}\nItem: ${body.itemTitle || '-'}\nNotes: ${body.message || '-'}`
      });
    }

    // Optional Google Apps Script webhook
    if (process.env.GOOGLE_SCRIPT_WEBHOOK_URL) {
      await fetch(process.env.GOOGLE_SCRIPT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, customerName, customerPhone: phoneClean, ...body })
      }).catch(() => {});
    }

    return new Response(
      JSON.stringify({
        success: true,
        reference,
        message: 'Your enquiry has been received.'
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: 'Failed to process enquiry.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
