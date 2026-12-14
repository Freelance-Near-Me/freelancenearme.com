export const data: [string, RegExp, string, string][] = [
  [
    "Videography",
    /video|film|reel|captioned clip/,
    "Film a live show in Manchester next Friday and edit a 60-second highlight reel.",
    "Confirm coverage hours, audio setup and camera count.\nSpecify aspect ratios, music rights, raw footage and edit rounds.",
  ],
  [
    "Brand design",
    /brand|logo|graphic|graphic design/,
    "Design a logo and takeaway packaging for a new bakery in Bristol.",
    "Share concepts and revision stages.\nInclude editable artwork, print specifications, font licences and usage rights.",
  ],
  [
    "Web development",
    /website|online shop|web |developer|software|app\b|shopify/,
    "Build a mobile-friendly online shop for a Leeds ceramics studio with 30 products.",
    "Define pages, integrations and content responsibilities.\nInclude accessibility testing, hosting costs, launch support and code handover.",
  ],
  [
    "DJs & events",
    /\bdj|entertainment/,
    "DJ a company party for 120 people in Liverpool on 18 June.",
    "Confirm set times, music preferences and requests.\nList sound equipment, lighting, setup time, venue requirements and overtime rates.",
  ],
  [
    "Photography",
    /photo|headshot|portrait/,
    "Photograph a conference in London for £900. We need next-day edits.",
    "Cover arrivals, speakers, candid moments and group shots as relevant.\nConfirm image count, retouching, gallery delivery and usage rights.",
  ],
  [
    "Social content",
    /social|content|instagram|tiktok/,
    "Create a month of Instagram content for a York café.",
    "Agree channels, post count, formats and schedule.\nConfirm captions, approvals, publishing access and performance reporting.",
  ],
  [
    "IT support",
    /it support|wifi|wi-fi|network|laptop/,
    "Set up Wi-Fi and workstations for our new office in Cardiff.",
    "Confirm device inventory, site access and downtime window.\nQuote equipment separately and include connection tests and handover.",
  ],
  [
    "Hair & makeup",
    /hair|makeup|make-up/,
    "Provide hair styling for four people for a morning shoot in Glasgow.",
    "Confirm call time, individual looks, prep time, product preferences, trials and touch-ups.",
  ],
  [
    "Copywriting",
    /copywrit|writer|customer stories|blog|article/,
    "Write three customer stories for a Birmingham startup.",
    "Confirm interviews, audience, tone, word count, fact checking, revisions and publishing format.",
  ],
  [
    "Audio & podcasts",
    /audio|podcast|sound engineer/,
    "Record and edit a two-person podcast in Brighton.",
    "Confirm studio, microphones, session length, noise cleanup, mastering and transcript delivery.",
  ],
  [
    "Event production",
    /event|product launch|conference|stage|party/,
    "Run a product launch for 150 guests in Sheffield.",
    "Provide a running order, crew plan, supplier responsibilities, venue access times and contingency plan.",
  ],
  [
    "AI & automation",
    /automation|automate|chatbot|\bai\b|workflow/,
    "Automate weekly client reports from a spreadsheet and flag missing entries for review.",
    "Define the source, trigger, permissions, expected output, manual review and error handling. Test with sample data before rollout.",
  ],
  [
    "Other services",
    /$^/,
    "",
    "Describe the expected outcome, key milestones, materials, responsibilities and completion criteria.",
  ],
];

export function plan(text: string, selected?: number, quick = false) {
  const found = /\b(automate|automation|chatbot)\b/i.test(text)
    ? 11
    : data.findIndex((row) => row[1].test(text.toLowerCase()));
  const index = selected ?? (found < 0 ? data.length - 1 : found);
  return {
    index,
    text,
    quick,
    place:
      text.match(/\bin ([A-Z][a-zA-Z-]+(?: [A-Z][a-zA-Z-]+)*)/)?.[1] ||
      (/remote/i.test(text) ? "Remote" : ""),
    timing:
      text.match(
        /(?:next |this )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?/i,
      )?.[0] || "",
    budget: text.match(/[£$€]\s?\d[\d,]*(?:\.\d+)?[kK]?/)?.[0] || "",
    scope: quick ? "" : data[index][3],
  };
}

export function formatBrief(p: ReturnType<typeof plan>) {
  return [
    p.quick ? "Quick task" : data[p.index][0] + " — Project brief",
    p.text,
    "Location: " +
      (p.place || "To confirm") +
      "\nTiming: " +
      (p.timing || "Flexible") +
      "\nBudget: " +
      (p.budget || "Open to quotes"),
    p.scope,
    p.quick
      ? "Please confirm a fixed price and delivery time."
      : "Please confirm availability, itemised costs, delivery dates and examples of similar work.",
  ].join("\n\n");
}

export const handoffKey = "fnm:posting:v1";

export function aiPrompt(p: ReturnType<typeof plan>) {
  return [
    "Help me complete this task. Use the request below as project context.",
    p.text,
    p.scope,
    p.timing && "Deadline: " + p.timing,
    "Separate work you can draft here from work that needs a person, permission or an on-site visit.",
    "Produce a first draft where possible. Flag assumptions, cite any facts that need verification and finish with a short acceptance checklist. Do not claim to have performed real-world actions.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
