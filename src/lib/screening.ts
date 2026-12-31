import { sql } from "@/lib/db";

const AD_PHRASES = [
  "call now",
  "limited offer",
  "free quote",
  "dm me",
  "crypto",
  "investment",
  "work from home",
  "click here",
  "promo code",
  "wholesale",
  "services starting at",
  "buy now",
  "act now",
  "make money",
  "earn cash",
  "risk free",
  "mlm",
];

const URL_RE = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|io|co|us|info|biz|xyz|shop|store)\b/i;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_RE = /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b|\b\d{10,}\b/;
const REPEAT_RE = /(.)\1{4,}/;
const EMOJI_RE = /\p{Extended_Pictographic}/gu;

export type ScreenInput = {
  userId: string;
  listingId?: string;
  title: string;
  description: string;
  wantsInReturn: string;
};

export type ScreenResult = {
  hold: boolean;
  reason: string;
};

type PosterState = {
  is_trusted: boolean;
  completed_trades: string;
  recent_posts: string;
};

function listingText(input: ScreenInput): string {
  return `${input.title}\n${input.description}\n${input.wantsInReturn}`.trim();
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function similar(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  if (longer.includes(shorter) && shorter.length / longer.length >= 0.86) return true;
  const aTokens = new Set(a.split(" ").filter((token) => token.length > 2));
  const bTokens = new Set(b.split(" ").filter((token) => token.length > 2));
  if (aTokens.size === 0 || bTokens.size === 0) return false;
  let shared = 0;
  for (const token of aTokens) if (bTokens.has(token)) shared += 1;
  return shared / Math.max(aTokens.size, bTokens.size) >= 0.86;
}

function capsHeavy(text: string): boolean {
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length < 16) return false;
  const upper = letters.replace(/[^A-Z]/g, "").length;
  return upper / letters.length >= 0.72;
}

function emojiHeavy(text: string): boolean {
  return (text.match(EMOJI_RE) ?? []).length >= 6;
}

async function posterState(userId: string): Promise<PosterState> {
  const rows = await sql<PosterState>(
    `select
       coalesce(u.is_trusted, false) as is_trusted,
       (select count(*)::text from listings l where l.user_id = u.id and l.status = 'traded') as completed_trades,
       (select count(*)::text from listings l
         where l.user_id = u.id and l.status <> 'deleted' and l.created_at > now() - interval '15 minutes') as recent_posts
     from users u
     where u.id = $1`,
    [userId],
  );
  return rows[0] ?? { is_trusted: false, completed_trades: "0", recent_posts: "0" };
}

async function duplicateReason(input: ScreenInput): Promise<string | null> {
  const needle = normalize(`${input.title} ${input.description}`);
  if (needle.length < 12) return null;
  const rows = await sql<{ id: string; title: string; description: string }>(
    `select id, title, description
     from listings
     where status <> 'deleted'
       and created_at > now() - interval '30 days'
       and ($1::uuid is null or id <> $1)
     order by created_at desc
     limit 80`,
    [input.listingId ?? null],
  );
  for (const row of rows) {
    if (similar(needle, normalize(`${row.title} ${row.description}`))) {
      return "This looks like a duplicate of a recent listing.";
    }
  }
  return null;
}

export async function newAccountDailyLimitReached(userId: string): Promise<boolean> {
  const rows = await sql<{ completed_trades: string; today_posts: string }>(
    `select
       (select count(*)::text from listings l where l.user_id = $1 and l.status = 'traded') as completed_trades,
       (select count(*)::text from listings l
         where l.user_id = $1 and l.status <> 'deleted' and l.created_at >= date_trunc('day', now())) as today_posts`,
    [userId],
  );
  const completed = Number(rows[0]?.completed_trades ?? 0);
  const today = Number(rows[0]?.today_posts ?? 0);
  return completed === 0 && today >= 2;
}

function ruleReasons(text: string, poster: PosterState, skipContactChecks: boolean): string[] {
  const reasons: string[] = [];
  const lower = text.toLowerCase();

  if (!skipContactChecks) {
    if (URL_RE.test(text)) reasons.push("The listing includes a web link.");
    if (PHONE_RE.test(text)) reasons.push("The listing includes a phone number.");
    if (EMAIL_RE.test(text)) reasons.push("The listing includes an email address.");
  }

  const phrase = AD_PHRASES.find((item) => lower.includes(item));
  if (phrase) reasons.push(`The listing uses sales language ("${phrase}").`);
  if (capsHeavy(text)) reasons.push("The listing uses excessive capital letters.");
  if (emojiHeavy(text)) reasons.push("The listing uses a lot of emoji.");
  if (REPEAT_RE.test(text)) reasons.push("The listing repeats the same character many times.");
  if (Number(poster.recent_posts) >= 3) reasons.push("This account posted several listings in a short time.");
  return reasons;
}

function screeningBaseUrl(): string | null {
  const raw = (process.env.AI_SCREENING_BASE_URL?.trim() || "https://api.x.ai/v1").replace(/\/$/, "");
  try {
    const url = new URL(raw);
    const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    if (url.protocol === "https:" || (url.protocol === "http:" && local)) return raw;
  } catch {
    return null;
  }
  return null;
}

async function aiScreen(title: string, description: string): Promise<string | null> {
  const key = process.env.AI_SCREENING_API_KEY?.trim() ?? "";
  if (!key) return null;
  const base = screeningBaseUrl();
  if (!base) return null;
  const model = process.env.AI_SCREENING_MODEL?.trim() || "grok-4.3";

  try {
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You screen posts for a free county barter board. Decide if the post is a genuine neighbor-to-neighbor barter, share, or giveaway, or if it is spam, advertising, a scam, or business promotion. Reply with JSON only: {\"genuine\": true or false, \"reason\": \"short reason\"}.",
          },
          {
            role: "user",
            content: `Title: ${title}\nDescription: ${description}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content?.trim() ?? "";
    const jsonText = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const parsed = JSON.parse(jsonText) as { genuine?: unknown; reason?: unknown };
    if (parsed.genuine === false) {
      const reason = typeof parsed.reason === "string" ? parsed.reason.trim().slice(0, 180) : "";
      return reason || "The optional check thought this may be an ad or scam.";
    }
    return null;
  } catch {
    // Rules still decide when the optional check is missing, slow, or unreadable.
    return null;
  }
}

export async function screenListing(input: ScreenInput): Promise<ScreenResult> {
  const poster = await posterState(input.userId);
  const completedTrades = Number(poster.completed_trades);
  const skipContactChecks = poster.is_trusted || completedTrades > 0;
  const text = listingText(input);
  const reasons = ruleReasons(text, poster, skipContactChecks);
  const duplicate = await duplicateReason(input);
  if (duplicate) reasons.push(duplicate);

  const aiReason = await aiScreen(input.title, input.description);
  if (aiReason) reasons.push(aiReason);

  if (reasons.length === 0) return { hold: false, reason: "" };
  return { hold: true, reason: reasons.slice(0, 3).join(" ") };
}
