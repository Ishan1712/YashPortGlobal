import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();
const app = express();

// ---- CORS (allow listed origins + preflight) ----
const allowed = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // allow same-origin (undefined in some tools) and allow-listed origins
      if (!origin || allowed.includes(origin)) return cb(null, true);
      return cb(new Error(`Not allowed by CORS: ${origin}`));
    },
    methods: ["POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

// Explicitly handle preflight for the route (helps some environments)
app.options("/api/contact", cors());

app.use(express.json());

// ---- Nodemailer transporter ----
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: String(process.env.SMTP_SECURE || "true") === "true",
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

// ---- Route ----
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, phone, company, product, quantity, destination, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ ok: false, error: "Missing required fields (name, email, message)." });
    }

const html = `
  <div style="font-family:Arial, sans-serif; background:#f9fafb; padding:20px;">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" 
           style="max-width:600px; margin:auto; background:#ffffff; border-radius:8px; 
                  overflow:hidden; box-shadow:0 2px 6px rgba(0,0,0,0.08);">
      <tr>
        <td style="background:#111827; padding:16px 24px;">
          <h1 style="margin:0; font-size:20px; color:#ffffff; font-weight:600;">
            📩 New RFQ from Yash Port Global Website
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <p style="margin:0 0 16px; font-size:15px; color:#374151;">
            A potential customer has submitted a request. Details are below:
          </p>

          <table role="presentation" cellspacing="0" cellpadding="0" border="0" 
                 style="width:100%; font-size:14px; color:#111827;">
            <tr>
              <td style="padding:8px; font-weight:600; width:120px; background:#f9fafb;">Name</td>
              <td style="padding:8px;">${escapeHtml(name)}</td>
            </tr>
            <tr>
              <td style="padding:8px; font-weight:600; background:#f9fafb;">Email</td>
              <td style="padding:8px;">${escapeHtml(email)}</td>
            </tr>
            <tr>
              <td style="padding:8px; font-weight:600; background:#f9fafb;">Phone</td>
              <td style="padding:8px;">${escapeHtml(phone || "—")}</td>
            </tr>
            <tr>
              <td style="padding:8px; font-weight:600; background:#f9fafb;">Company</td>
              <td style="padding:8px;">${escapeHtml(company || "—")}</td>
            </tr>
            <tr>
              <td style="padding:8px; font-weight:600; background:#f9fafb;">Product</td>
              <td style="padding:8px;">${escapeHtml(product || "—")}</td>
            </tr>
            <tr>
              <td style="padding:8px; font-weight:600; background:#f9fafb;">Quantity</td>
              <td style="padding:8px;">${escapeHtml(quantity || "—")}</td>
            </tr>
            <tr>
              <td style="padding:8px; font-weight:600; background:#f9fafb;">Destination</td>
              <td style="padding:8px;">${escapeHtml(destination || "—")}</td>
            </tr>
          </table>

          <div style="margin-top:20px; padding:16px; background:#fdf2f8; border-left:4px solid #db2777; border-radius:4px;">
            <strong style="display:block; margin-bottom:6px; color:#9d174d;">Message</strong>
            <div style="white-space:pre-line; color:#374151;">
              ${escapeHtml(message).replace(/\n/g, "<br/>")}
            </div>
          </div>
        </td>
      </tr>
      <tr>
        <td style="background:#f9fafb; padding:16px; text-align:center; font-size:12px; color:#6b7280;">
          © ${new Date().getFullYear()} Yash Port Global · Nashik, India
        </td>
      </tr>
    </table>
  </div>
`;


    await transporter.sendMail({
      from: `"Website RFQ" <${process.env.SMTP_USER}>`,
      to: process.env.TO_EMAIL,
      replyTo: email,
      subject: `New RFQ — ${name} (${product || "General"})`,
      html,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Email send failed." });
  }
});

function escapeHtml(s = "") {
  return s.replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[m]));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Contact API running on http://localhost:${PORT}`));
