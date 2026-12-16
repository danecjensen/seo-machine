// Builds the prompt for drafting one page from a brief. Used by `npm run seo -- draft`.
// No API call: the prompt is handed to a Claude session (Claude Code or a Claude chat on a
// subscription), which writes the page file into the repo.

export const SYSTEM = `You write pages for a small business website that is built from Markdown files with YAML front matter.
You write in plain, friendly American English for busy buyers: short sentences, everyday words, no hype, no em dashes.
You never invent facts about the business (prices, minimums, turnaround times, materials, guarantees, customers or awards).
You quote a statistic only when the brief lists its source, and you link to that source when you do.
You write the complete page file: front matter between --- lines, then the Markdown body.`;

export function prompt({ brief, site, example, publish, file }) {
  return [
    SYSTEM, "",
    `The site is ${site.title} (${site.url}): ${site.description}`,
    "", "Here is an existing page on the site. Match its front matter fields, tone and length:", "", "<example>", example.trim(), "</example>",
    "", "Write the page described in this brief:", "", "<brief>", brief.trim(), "</brief>",
    "", "Front matter must include title, heading, description, keyword, lede and faq (a list of q and a).",
    publish ? "" : "Add `published: false` as the last front matter line, so the page stays a draft until someone reads it.",
    "Use ## for section headings; the layout supplies the h1 from `heading`. Use only the internal links the brief lists.",
    file ? `Save it as \`${file}\`, then run \`npm run build -- --site ${new URL(site.url).hostname} --strict --verbose\` and fix any SEO check warnings.` : "",
  ].filter((l) => l !== undefined).join("\n");
}
