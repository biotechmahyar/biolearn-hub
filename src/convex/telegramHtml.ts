// Shared helper: convert Markdown produced by AI models into the subset of
// HTML that Telegram accepts (parse_mode "HTML"). Telegram does not render
// Markdown, so raw markdown shows up as literal text otherwise.
export function escapeTelegramHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inline(s: string): string {
  let t = escapeTelegramHtml(s);
  // inline code
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  // bold
  t = t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  t = t.replace(/__(.+?)__/g, "<b>$1</b>");
  // italic (single, not part of bold)
  t = t.replace(/(^|[^*])\*(?!\*)([^*]+?)(?<!\*)\*(?![*])/g, "$1<i>$2</i>");
  t = t.replace(/(^|[^_])_(?!_)([^_]+?)(?<!_)_(?!_)/g, "$1<i>$2</i>");
  // strikethrough
  t = t.replace(/~~(.+?)~~/g, "<s>$1</s>");
  // links
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return t;
}

export function mdToTelegramHtml(md: string): string {
  const lines = (md ?? "").split(/\n/);
  const out: string[] = [];
  let inCode = false;
  const codeBuf: string[] = [];
  for (const raw of lines) {
    const line = raw;
    if (/^\s*```/.test(line)) {
      if (inCode) {
        out.push("<pre>" + escapeTelegramHtml(codeBuf.join("\n")) + "</pre>");
        codeBuf.length = 0;
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }
    // horizontal rule
    if (/^\s*([-*_]){3,}\s*$/.test(line)) {
      out.push("");
      continue;
    }
    // heading
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) {
      out.push("<b>" + inline(h[1]) + "</b>");
      continue;
    }
    // blockquote
    const bq = line.match(/^>\s?(.*)$/);
    if (bq) {
      out.push("<blockquote>" + inline(bq[1]) + "</blockquote>");
      continue;
    }
    // bullet list
    const bullet = line.match(/^(\s*)[-*+]\s+(.*)$/);
    if (bullet) {
      out.push(bullet[1] + "• " + inline(bullet[2]));
      continue;
    }
    // numbered list
    const num = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
    if (num) {
      out.push(num[1] + num[2] + ". " + inline(num[3]));
      continue;
    }
    out.push(inline(line));
  }
  if (inCode && codeBuf.length) {
    out.push("<pre>" + escapeTelegramHtml(codeBuf.join("\n")) + "</pre>");
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
