'use client';

import { useState } from 'react';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { Copy, Check } from 'lucide-react';

import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { coldarkDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownContentProps {
  content: string;
}

function CodeBlock({
  language,
  children,
}: {
  language: string;
  children: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    await navigator.clipboard.writeText(children);

    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-zinc-800 shadow-xl">

      {/* Header */}

      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3">

        <div className="flex items-center gap-2">

          <div className="h-3 w-3 rounded-full bg-red-500" />

          <div className="h-3 w-3 rounded-full bg-yellow-500" />

          <div className="h-3 w-3 rounded-full bg-green-500" />

          <span className="ml-3 text-xs uppercase tracking-widest text-zinc-400">
            {language || 'terminal'}
          </span>

        </div>

        <button
          onClick={copyCode}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy
            </>
          )}
        </button>

      </div>

      <SyntaxHighlighter
        language={language}
        style={coldarkDark}
        customStyle={{
          margin: 0,
          padding: '24px',
          background: '#09090b',
          fontSize: '15px',
          borderRadius: 0,
        }}
      >
        {children}
      </SyntaxHighlighter>

    </div>
  );
}

    export function MarkdownContent({
      content,
    }: MarkdownContentProps) {
      return (
        <article className="markdown-content">

          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{

              h1: ({ children }) => (
                <h1 className="mb-8 mt-2 text-5xl font-black tracking-tight text-zinc-900">
                  {children}
                </h1>
              ),

              h2: ({ children }) => (
                <h2 className="mb-6 mt-14 border-b border-zinc-200 pb-3 text-3xl font-bold text-zinc-900">
                  {children}
                </h2>
              ),

              h3: ({ children }) => (
                <h3 className="mb-4 mt-10 text-2xl font-semibold text-zinc-900">
                  {children}
                </h3>
              ),

              h4: ({ children }) => (
                <h4 className="mb-3 mt-8 text-xl font-semibold text-zinc-800">
                  {children}
                </h4>
              ),

              p: ({ children }) => (
                <p className="mb-6 text-[17px] leading-8 text-zinc-700">
                  {children}
                </p>
              ),

              ul: ({ children }) => (
                <ul className="mb-8 ml-6 list-disc space-y-3 text-zinc-700">
                  {children}
                </ul>
              ),

              ol: ({ children }) => (
                <ol className="mb-8 ml-6 list-decimal space-y-3 text-zinc-700">
                  {children}
                </ol>
              ),

              li: ({ children }) => (
                <li className="pl-1 leading-7">
                  {children}
                </li>
              ),

              hr: () => (
                <hr className="my-12 border-zinc-200" />
              ),

              blockquote: ({ children }) => (
                <blockquote className="my-8 rounded-r-2xl border-l-4 border-primary-main bg-primary-main/5 p-5 italic text-zinc-700">
                  {children}
                </blockquote>
              ),          table: ({ children }) => (
                <div className="my-8 overflow-x-auto rounded-2xl border border-zinc-200">
                  <table className="min-w-full">
                    {children}
                  </table>
                </div>
              ),

              thead: ({ children }) => (
                <thead className="bg-zinc-100">
                  {children}
                </thead>
              ),

              th: ({ children }) => (
                <th className="border-b border-zinc-200 px-5 py-3 text-left font-semibold text-zinc-900">
                  {children}
                </th>
              ),

              td: ({ children }) => (
                <td className="border-b border-zinc-100 px-5 py-4 text-zinc-700">
                  {children}
                </td>
              ),

              img: ({ src, alt }) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src || ''}
                  alt={alt || ''}
                  className="my-8 rounded-2xl border border-zinc-200 shadow-sm"
                />
              ),

              code({ children, className }) {
                const match = /language-(\w+)/.exec(className || '');

                if (!match) {
                  return (
                    <code className="rounded-md bg-primary-main/10 px-2 py-1 font-mono text-sm text-primary-main">
                      {children}
                    </code>
                  );
                }

                const language = match[1];
    const code = String(children).replace(/\n$/, '');

    if (language === 'text') {
      return (
        <pre className="my-8 overflow-x-auto rounded-2xl bg-purple-50 p-6 font-mono text-sm leading-7 text-purple-1000 whitespace-pre font-semibold">
          <code>{code}</code>
        </pre>
      );
    }

    return (
      <CodeBlock language={language}>
        {code}
      </CodeBlock>
    );
              },

              pre: ({ children }) => <>{children}</>,
            }}
          >
            {content}
          </ReactMarkdown>

    </article>
  );
}