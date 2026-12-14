const nodemailer = require("nodemailer")
const config = require("../config")

// Existing Nodemailer + Gmail integration. `message` is kept for backwards
// compatibility with the original admin callers; `html` was added for the
// customer OTP template. The OTP itself is never logged here.
const sendEmail = async ({ to, subject, message, html }) => {
    const mailer = nodemailer.createTransport({
        auth: { user: config.EMAIL, pass: config.EMAIL_PASS },
        service: "gmail",
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
    })

    const info = await mailer.sendMail({
        from: config.EMAIL,
        to,
        subject,
        text: message,
        ...(html ? { html } : {}),
    })

    console.log("email send success")

    return info
}

module.exports = sendEmail
