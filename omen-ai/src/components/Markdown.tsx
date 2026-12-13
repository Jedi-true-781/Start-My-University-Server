"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="group/code my-3 overflow-hidden rounded-xl border border-line bg-black/50">
      <div className="flex items-center justify-between border-b border-line bg-white/[0.03] px-3 py-1.5 text-[11px] text-faint">
        <span className="font-mono uppercase tracking-wider">{lang || "code"}</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-fg"
          aria-label="Copy code"
        >
          {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-[#e4e2f0]">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

/** Safe markdown: raw HTML is never rendered (no rehype-raw); links open in a new tab. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-omen text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">
              {children}
            </a>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const text = String(children ?? "");
            const m = /language-(\w+)/.exec(className || "");
            if (m || text.includes("\n")) return <CodeBlock lang={m?.[1] || ""} code={text.replace(/\n$/, "")} />;
            return <code>{children}</code>;
          },
          img: ({ alt }) => <span className="text-faint">[image: {alt}]</span>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
