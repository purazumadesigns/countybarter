import { appendFile } from "node:fs/promises";
import { ensureSiteConfig, loadSiteConfig } from "@/lib/siteConfig";

const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

export function emailConfigured(): boolean {
  return (process.env.RESEND_API_KEY?.trim() ?? "") !== "";
}

/** Local preview can log the link. The published app needs a real mail key. */
export function resetEmailAvailable(): boolean {
  return emailConfigured() || !published;
}

function fromAddress(): string {
  const config = loadSiteConfig();
  return config.emailFrom || `${config.appName} <hello@example.com>`;
}

export type ResetEmailResult = { ok: boolean; error?: string };

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<ResetEmailResult> {
  await ensureSiteConfig();
  const key = process.env.RESEND_API_KEY?.trim() ?? "";
  const appName = loadSiteConfig().appName;
  const subject = `Reset your ${appName} password`;
  const text = [
    `Someone asked to reset the password for this ${appName} account.`,
    "",
    "Open this link to choose a new password. It works once and expires in 1 hour:",
    resetUrl,
    "",
    "If you did not ask for this, you can ignore this email. Your password will stay the same.",
  ].join("\n");

  if (!key) {
    if (!published) {
      await appendFile(
        "/tmp/county-barter-reset-mail.log",
        `${new Date().toISOString()} ${to} ${resetUrl}\n`,
        "utf8",
      ).catch(() => undefined);
    }
    return { ok: false, error: "RESEND_API_KEY is not set." };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [to],
      subject,
      text,
    }),
  });
  if (response.ok) return { ok: true };

  const body = await response.text().catch(() => "");
  let message = body.trim();
  try {
    const parsed = JSON.parse(body) as { message?: string; name?: string };
    message = [parsed.name, parsed.message].filter(Boolean).join(": ") || message;
  } catch {
    // Keep the raw Resend body when it is not JSON.
  }
  return { ok: false, error: message || `Resend returned HTTP ${response.status}.` };
}
