import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import puppeteer from "puppeteer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json({ limit: "5mb" }));

app.post("/api/download/pdf", async (req, res) => {
  try {
    const html = req.body?.html;
    const filename = (req.body?.filename || "resume")
      .toString()
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "resume";

    if (!html || typeof html !== "string") {
      return res.status(400).json({ error: "Missing 'html' string in request body." });
    }

    const browser = await puppeteer.launch({
      headless: true
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1240, height: 1754, deviceScaleFactor: 2 });
      await page.setContent(html, { waitUntil: "networkidle0" });

      const pdf = await page.pdf({
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: "12mm", right: "12mm", bottom: "12mm", left: "12mm" }
      });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}.pdf"`);
      return res.status(200).send(pdf);
    } finally {
      await browser.close();
    }
  } catch (err) {
    return res.status(500).json({ error: "PDF generation failed.", details: String(err?.message || err) });
  }
});

app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "resume-generator.html"));
});

const port = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Resume app running on http://localhost:${port}`);
});

