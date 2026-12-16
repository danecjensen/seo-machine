// Drafts one page from a brief with Claude. Used by `npm run seo -- draft`.
// Credentials: ANTHROPIC_API_KEY, or a profile from `ant auth login` (the SDK reads either).
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.SEO_MODEL || "claude-opus-5-5";

const SYSTEM = `You write pages for a small business website that is built from Markdown files with YAML front matter.
You write in plain, friendly American English for busy buyers: short sentences, everyday words, no hype, no em dashes.
You never invent facts about the business (prices, minimums, turnaround times, materials, guarantees, customers or awards).
You quote a statistic only when the brief lists its source, and you link to that source when you do.
You reply with the complete file and nothing else: front matter between --- lines, then the Markdown body.`;

export function prompt({ brief, site, example, publish }) {
  return [
    `The site is ${site.title} (${site.url}): ${site.description}`,
    "", "Here is an existing page on the site. Match its front matter fields, tone and length:", "", "<example>", example.trim(), "</example>",
    "", "Write the page described in this brief:", "", "<brief>", brief.trim(), "</brief>",
    "", "Front matter must include title, heading, description, keyword, lede and faq (a list of q and a).",
    publish ? "" : "Add `published: false` as the last front matter line, so the page stays a draft until someone reads it.",
    "Use ## for section headings; the layout supplies the h1 from `heading`. Use only the internal links the brief lists.",
  ].filter((l) => l !== undefined).join("\n");
}

// Pull the file out of the reply, in case it came wrapped in a code fence.
export function extractFile(text) {
  const fenced = /```(?:markdown|md)?\n([\s\S]*?)\n```/.exec(text);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("---");
  return start > -1 ? body.slice(start) + "\n" : body + "\n";
}

export async function draftPage(input, client = new Anthropic()) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high" },
    // If a safety check declines the request, the API retries it on a fallback model in the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: prompt(input) }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined to write this page.");
  if (response.stop_reason === "max_tokens") throw new Error("The draft ran past the length limit; nothing was written.");
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return extractFile(text);
}
