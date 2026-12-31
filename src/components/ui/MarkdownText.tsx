import { Fragment, type ReactNode } from 'react';

// Pure-React, XSS-safe Markdown renderer (no dangerouslySetInnerHTML).
// Formats headings, bold/italic/strikethrough, inline code, links, lists,
// blockquotes, horizontal rules, and tables cleanly like Antigravity chat prose.

function safeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  return null;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Matches: `code`, **bold**, __bold__, ~~strike~~, *italic*, [label](url), bare https:// URLs
  const pattern =
    /(`[^`]+`|\*\*[^*\n]+?\*\*|__[^_\n]+?__|~~[^~\n]+?~~|(?<!\*)\*[^*\n]+?\*(?!\*)|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>()]+)/g;

  let last = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(<Fragment key={`${keyPrefix}-t-${idx++}`}>{text.slice(last, match.index)}</Fragment>);
    }
    const token = match[0];

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded border border-slate-200/80 bg-[#f1f5fb] px-1.5 py-[1px] font-mono-code text-[0.86em] font-medium text-slate-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-slate-900">
          {renderInline(token.slice(2, -2), `${keyPrefix}-bi-${idx}`)}
        </strong>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <del key={`${keyPrefix}-s-${idx++}`} className="text-slate-500 line-through">
          {renderInline(token.slice(2, -2), `${keyPrefix}-si-${idx}`)}
        </del>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic text-slate-800">
          {renderInline(token.slice(1, -1), `${keyPrefix}-ii-${idx}`)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = safeHref(linkMatch[2]);
        if (href) {
          nodes.push(
            <a
              key={`${keyPrefix}-a-${idx++}`}
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="rs-link"
            >
              {linkMatch[1]}
            </a>
          );
        } else {
          nodes.push(<Fragment key={`${keyPrefix}-at-${idx++}`}>{linkMatch[1]}</Fragment>);
        }
      } else {
        nodes.push(<Fragment key={`${keyPrefix}-lt-${idx++}`}>{token}</Fragment>);
      }
    } else if (/^https?:\/\//i.test(token)) {
      const cleaned = token.replace(/[.,;:!?]+$/, '');
      const trailing = token.slice(cleaned.length);
      const href = safeHref(cleaned);
      if (href) {
        nodes.push(
          <a
            key={`${keyPrefix}-u-${idx++}`}
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="rs-link break-all"
          >
            {cleaned}
          </a>
        );
        if (trailing) nodes.push(<Fragment key={`${keyPrefix}-ut-${idx++}`}>{trailing}</Fragment>);
      } else {
        nodes.push(<Fragment key={`${keyPrefix}-ur-${idx++}`}>{token}</Fragment>);
      }
    }

    last = match.index + token.length;
  }

  if (last < text.length) {
    nodes.push(<Fragment key={`${keyPrefix}-end`}>{text.slice(last)}</Fragment>);
  }
  return nodes;
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function MarkdownText({
  content,
  className = '',
  orderedListStart,
}: {
  content: string;
  className?: string;
  orderedListStart?: number;
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-3.5 border-slate-200" />);
      i += 1;
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].replace(/\s+#+$/, '');
      if (level === 1) {
        blocks.push(
          <h2 key={`h-${i}`} className="mt-4 mb-1.5 text-[18px] font-bold tracking-[-0.015em] text-slate-900 first:mt-0">
            {renderInline(text, `h-${i}`)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3 key={`h-${i}`} className="mt-4 mb-1.5 text-[16px] font-bold tracking-[-0.01em] text-slate-900 first:mt-0">
            {renderInline(text, `h-${i}`)}
          </h3>
        );
      } else if (level === 3) {
        blocks.push(
          <h4 key={`h-${i}`} className="mt-3.5 mb-1 text-[14.5px] font-semibold text-slate-900 first:mt-0">
            {renderInline(text, `h-${i}`)}
          </h4>
        );
      } else {
        blocks.push(
          <h5 key={`h-${i}`} className="mt-3 mb-1 text-[13.5px] font-semibold text-slate-800 first:mt-0">
            {renderInline(text, `h-${i}`)}
          </h5>
        );
      }
      i += 1;
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-2.5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead className="bg-[#f4f7fc] text-slate-700">
              <tr>
                {headers.map((h, ci) => (
                  <th key={ci} className="border-b border-slate-200 px-3 py-2 font-semibold whitespace-nowrap">
                    {renderInline(h, `th-${i}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3 py-2 align-top text-slate-700">
                      {renderInline(r[ci] ?? '', `td-${i}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2.5 rounded-r-md border-l-[3px] border-[#a1a1aa] bg-[#f4f4f5] px-3.5 py-2 text-[13.5px] leading-[1.6] text-slate-700"
        >
          {quoteLines.map((ql, qi) => (
            <p key={qi} className={qi > 0 ? 'mt-1' : ''}>
              {renderInline(ql, `bq-${i}-${qi}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered list (- / * / •)
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: Array<{ indent: number; text: string }> = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        const lm = lines[i].match(/^(\s*)[-*•]\s+(.*)$/);
        if (lm) {
          items.push({ indent: lm[1].length, text: lm[2] });
        }
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-5 list-disc marker:text-slate-400">
          {items.map((item, li) => (
            <li
              key={li}
              className="leading-[1.65] text-slate-800"
              style={item.indent >= 2 ? { marginLeft: '1rem', listStyleType: 'circle' } : undefined}
            >
              {renderInline(item.text, `ul-${i}-${li}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...) — preserves explicit numbering (e.g. "2. Commit") across split code blocks
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: Array<{ num: number; text: string }> = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const lm = lines[i].match(/^\s*(\d+)[.)]\s+(.*)$/);
        if (lm) items.push({ num: Number(lm[1]), text: lm[2] });
        i += 1;
      }
      const startNum = orderedListStart ?? items[0]?.num ?? 1;
      blocks.push(
        <ol
          key={`ol-${i}`}
          start={startNum}
          className="my-2 space-y-1.5 pl-5 list-decimal marker:font-medium marker:text-neutral-500"
        >
          {items.map((item, li) => (
            <li key={li} className="leading-[1.65] text-slate-800">
              {renderInline(item.text, `ol-${i}-${li}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (stop at blank line or next block construct)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (
        !curTrim ||
        /^(#{1,4})\s+/.test(curTrim) ||
        /^(?:-{3,}|\*{3,}|_{3,})$/.test(curTrim) ||
        curTrim.startsWith('>') ||
        /^\s*[-*•]\s+/.test(cur) ||
        /^\s*\d+[.)]\s+/.test(cur) ||
        (curTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(curTrim);
      i += 1;
    }
    blocks.push(
      <p key={`p-${i}`} className="leading-[1.68] text-slate-800">
        {paraLines.map((pl, pi) => (
          <Fragment key={pi}>
            {pi > 0 && <br />}
            {renderInline(pl, `p-${i}-${pi}`)}
          </Fragment>
        ))}
      </p>
    );
  }

  return <div className={`space-y-2.5 text-[14px] ${className}`}>{blocks}</div>;
}
