"use client";

import Markdown, { type Components } from "react-markdown";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/core/lib/utils";

type Segment =
  | { kind: "md"; text: string }
  | { kind: "table"; headers: string[]; rows: string[][] };

const isSeparator = (line: string) =>
  /^\|?[\s:|-]+\|[\s:|-]+/.test(line.trim()) && /---/.test(line);

const splitCells = (line: string): string[] => {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((c) => c.trim());
};

/** Pull GFM pipe tables out so soft-break rewriting cannot break them. */
export function splitMarkdownTables(text: string): Segment[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const segments: Segment[] = [];
  let buffer: string[] = [];

  const flushMd = () => {
    if (!buffer.length) return;
    segments.push({ kind: "md", text: buffer.join("\n") });
    buffer = [];
  };

  let i = 0;
  while (i < lines.length) {
    const header = lines[i];
    const sep = lines[i + 1];
    if (
      header?.includes("|") &&
      sep &&
      isSeparator(sep) &&
      splitCells(header).length >= 2
    ) {
      flushMd();
      const headers = splitCells(header);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        const cells = splitCells(lines[i]);
        while (cells.length < headers.length) cells.push("");
        rows.push(cells.slice(0, headers.length));
        i += 1;
      }
      segments.push({ kind: "table", headers, rows });
      continue;
    }
    buffer.push(header ?? "");
    i += 1;
  }
  flushMd();
  return segments;
}

// Learner-facing content keeps its line breaks (lab values, short lists), and
// "•" bullets from the model become real Markdown lists.
const prepare = (text: string): string =>
  text
    .replace(/\r\n/g, "\n")
    .replace(/^[ \t]*[•●▪◦·][ \t]+/gm, "- ")
    .replace(/([^\n])\n(?!\n)/g, "$1  \n");

/** Render ++shared idea++ as an underlined mark for "this can be the same". */
function withUnderlines(children: ReactNode): ReactNode {
  if (typeof children !== "string") {
    if (Array.isArray(children)) {
      return children.map((child, i) => (
        <Fragment key={i}>{withUnderlines(child)}</Fragment>
      ));
    }
    return children;
  }
  const parts = children.split(/(\+\+[^+]+\+\+)/g);
  if (parts.length === 1) return children;
  return parts.map((part, i) => {
    const m = /^\+\+([^+]+)\+\+$/.exec(part);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    return (
      <u
        key={i}
        className="underline decoration-[var(--primary)] decoration-2 underline-offset-2"
      >
        {m[1]}
      </u>
    );
  });
}

const heading = ({ children }: { children?: React.ReactNode }) => (
  <p className="mb-1.5 mt-5 font-semibold text-zinc-900 first:mt-0">
    {withUnderlines(children)}
  </p>
);

const components: Components = {
  h1: heading,
  h2: heading,
  h3: heading,
  h4: heading,
  h5: heading,
  h6: heading,
  p: ({ children }) => (
    <p className="my-3 first:mt-0 last:mb-0">{withUnderlines(children)}</p>
  ),
  ul: ({ children }) => (
    <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-[var(--primary)]/50 first:mt-0 last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-1.5 pl-5 marker:text-zinc-500 first:mt-0 last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{withUnderlines(children)}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-zinc-900">
      {withUnderlines(children)}
    </strong>
  ),
  em: ({ children }) => <em className="italic">{withUnderlines(children)}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[var(--primary)] underline underline-offset-2"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-[var(--primary)]/30 pl-3 text-zinc-600">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="rounded bg-zinc-100 px-1 py-0.5 text-[0.9em]">{children}</code>
  ),
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-zinc-50 p-3 text-sm">
      {children}
    </pre>
  ),
  hr: () => <hr className="my-4 border-zinc-200" />,
};

function MarkdownTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  return (
    <div className="my-4 overflow-x-auto rounded-lg border border-zinc-200">
      <table className="w-full min-w-[20rem] border-collapse text-left text-sm">
        <thead className="bg-zinc-50">
          <tr>
            {headers.map((h, i) => (
              <th
                key={i}
                className="border-b border-zinc-200 px-3 py-2 font-semibold text-zinc-800"
              >
                <Markdown components={components} skipHtml>
                  {h}
                </Markdown>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} className="odd:bg-white even:bg-zinc-50/60">
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className="border-b border-zinc-100 px-3 py-2 align-top text-zinc-700 last:border-b-0"
                >
                  <Markdown components={components} skipHtml>
                    {cell}
                  </Markdown>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type MarkdownTextProps = {
  children: string;
  className?: string;
};

export function MarkdownText({ children, className }: MarkdownTextProps) {
  const segments = splitMarkdownTables(children);

  return (
    <div className={cn("leading-relaxed [overflow-wrap:anywhere]", className)}>
      {segments.map((seg, i) =>
        seg.kind === "table" ? (
          <MarkdownTable key={i} headers={seg.headers} rows={seg.rows} />
        ) : (
          <Markdown key={i} components={components} skipHtml>
            {prepare(seg.text)}
          </Markdown>
        )
      )}
    </div>
  );
}
