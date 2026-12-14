const config = require("../config")
const { OTP_PURPOSES } = require("./customer-otp")

const APP_NAME = config.APP_NAME || "Shop Admin"

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")

const getCustomerOtpEmail = ({
    otp,
    name,
    purpose = OTP_PURPOSES.LOGIN,
    expiresInMinutes,
}) => {
    const isEmailChange = purpose === OTP_PURPOSES.EMAIL_CHANGE
    const subject = isEmailChange
        ? `${APP_NAME}: verify your new email address`
        : `${APP_NAME}: your customer login code`
    const heading = isEmailChange
        ? "Verify your new email address"
        : "Customer login verification"
    const intro = isEmailChange
        ? "We received a request to use this email address for your store account. Enter the verification code below to confirm the change."
        : "Use the verification code below to sign in to your store account."
    const greeting = name ? `Hi ${escapeHtml(name)},` : "Hello,"
    const text = [
        greeting,
        "",
        intro,
        "",
        `Verification code: ${otp}`,
        "",
        `This code is valid for ${expiresInMinutes} minutes and can be used only once.`,
        "",
        "Security notice: never share this code with anyone. Our team will never ask you for it.",
        "",
        `If you did not request this code, you can safely ignore this email.`,
        "",
        APP_NAME,
    ].join("\n")

    const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;color:#0b1220;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6f9;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(11,18,32,0.08);">
            <tr>
              <td style="background:#0b1220;padding:24px 32px;">
                <span style="display:inline-block;width:34px;height:34px;line-height:34px;text-align:center;border-radius:9px;background:#0d6efd;color:#ffffff;font-size:18px;font-weight:700;vertical-align:middle;">S</span>
                <span style="color:#ffffff;font-size:20px;font-weight:700;vertical-align:middle;margin-left:10px;">${escapeHtml(APP_NAME)}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 16px;font-size:23px;line-height:1.3;color:#0b1220;">${heading}</h1>
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#344054;">${greeting}</p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#344054;">${intro}</p>
                <div style="margin:0 0 24px;padding:20px;border-radius:12px;background:#eef4ff;text-align:center;">
                  <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#5b6472;margin-bottom:8px;">Verification code</div>
                  <div style="font-size:36px;line-height:1.1;font-weight:700;letter-spacing:10px;color:#0d6efd;">${otp}</div>
                </div>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#344054;">This code is valid for <strong>${expiresInMinutes} minutes</strong> and can be used only once.</p>
                <div style="padding:16px;border-radius:12px;border:1px solid #f1d6a8;background:#fff8e8;">
                  <p style="margin:0;font-size:13px;line-height:1.6;color:#7a4b00;"><strong>Security notice:</strong> never share this code with anyone. Our team will never ask you for it. If you did not request this code, you can safely ignore this email.</p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;border-top:1px solid #e4e7ec;background:#fbfcfe;">
                <p style="margin:0;font-size:12px;line-height:1.6;color:#667085;">This is an automated message from ${escapeHtml(APP_NAME)}. Please do not reply to this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

    return { subject, text, html }
}

module.exports = { getCustomerOtpEmail, APP_NAME }
