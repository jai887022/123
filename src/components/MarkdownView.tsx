import React from 'react';

interface MarkdownViewProps {
  content: string;
}

export default function MarkdownView({ content }: MarkdownViewProps) {
  if (!content) return null;

  // Split content into blocks by double newline
  const blocks = content.split(/\n\n+/);

  return (
    <div className="space-y-4 text-zinc-700 leading-relaxed text-sm md:text-base">
      {blocks.map((block, blockIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        // Code block check
        if (trimmed.startsWith('```') && trimmed.endsWith('```')) {
          const lines = trimmed.split('\n');
          const language = lines[0].replace('```', '').trim();
          const codeContent = lines.slice(1, -1).join('\n');
          return (
            <div key={blockIdx} className="relative my-4 overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-950 font-mono text-xs text-zinc-300">
              <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-4 py-1.5 text-[10px] text-zinc-400 select-none">
                <span>{language || 'code'}</span>
                <span>Plaintext</span>
              </div>
              <pre className="overflow-x-auto p-4 leading-normal">
                <code>{codeContent}</code>
              </pre>
            </div>
          );
        }

        // Heading checks
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={blockIdx} className="text-base font-semibold text-zinc-900 tracking-tight pt-2">
              {renderInlineStyles(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={blockIdx} className="text-lg font-bold text-zinc-900 tracking-tight pt-3 border-b border-zinc-100 pb-1">
              {renderInlineStyles(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimMultiple(trimmed, '#').startsWith('# ')) {
          return (
            <h2 key={blockIdx} className="text-xl font-extrabold text-zinc-900 tracking-tight pt-4">
              {renderInlineStyles(trimmed.replace(/^#+\s+/, ''))}
            </h2>
          );
        }

        // Blockquote checks
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote key={blockIdx} className="border-l-4 border-zinc-300 bg-zinc-50 pl-4 py-2 text-zinc-600 italic rounded-r">
              {renderInlineStyles(trimmed.slice(2))}
            </blockquote>
          );
        }

        // Itemized list checks (unordered)
        if (trimmed.split('\n').every(line => line.trim().startsWith('- ') || line.trim().startsWith('* ') || line.trim().match(/^\d+\.\s/))) {
          const lines = trimmed.split('\n');
          const isOrdered = lines[0].trim().match(/^\d+\.\s/);
          
          if (isOrdered) {
            return (
              <ol key={blockIdx} className="list-decimal pl-5 space-y-1.5 text-zinc-700">
                {lines.map((line, lIdx) => (
                  <li key={lIdx} className="pl-1">
                    {renderInlineStyles(line.trim().replace(/^\d+\.\s+/, ''))}
                  </li>
                ))}
              </ol>
            );
          } else {
            return (
              <ul key={blockIdx} className="list-disc pl-5 space-y-1.5 text-zinc-700">
                {lines.map((line, lIdx) => (
                  <li key={lIdx} className="pl-1">
                    {renderInlineStyles(line.trim().replace(/^[-*]\s+/, ''))}
                  </li>
                ))}
              </ul>
            );
          }
        }

        // Standard paragraph fallback
        const lines = trimmed.split('\n');
        return (
          <p key={blockIdx}>
            {lines.map((line, lineIdx) => (
              <React.Fragment key={lineIdx}>
                {renderInlineStyles(line)}
                {lineIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

// Helper to remove starting/trailing chars count
function trimMultiple(str: string, char: string): string {
  let start = 0;
  while (start < str.length && str[start] === char) {
    start++;
  }
  return str.slice(start);
}

// Client-side lightweight formatter for bold (`**`), inline-code (` ` `), and simple links (`[text](url)`)
function renderInlineStyles(text: string): React.ReactNode[] {
  // We match inline codes, bolds, and links carefully
  const parts: React.ReactNode[] = [];
  let index = 0;

  // Let's use standard regex token scanning
  const regex = /(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\))/g;
  const matches = [...text.matchAll(regex)];

  if (matches.length === 0) {
    return [text];
  }

  for (const match of matches) {
    const matchText = match[0];
    const matchIdx = match.index!;

    // Append preceding raw text section
    if (matchIdx > index) {
      parts.push(text.substring(index, matchIdx));
    }

    if (matchText.startsWith('**') && matchText.endsWith('**')) {
      // Bold
      parts.push(
        <strong key={matchIdx} className="font-semibold text-zinc-900">
          {matchText.slice(2, -2)}
        </strong>
      );
    } else if (matchText.startsWith('`') && matchText.endsWith('`')) {
      // Inline code style
      parts.push(
        <code key={matchIdx} className="bg-zinc-100 font-mono text-xs px-1.5 py-0.5 rounded text-zinc-800 border border-zinc-200/50">
          {matchText.slice(1, -1)}
        </code>
      );
    } else if (matchText.startsWith('[') && matchText.includes('](')) {
      // Markdown link helper
      const closeBracket = matchText.indexOf('](');
      const linkText = matchText.slice(1, closeBracket);
      const linkUrl = matchText.slice(closeBracket + 2, -1);
      parts.push(
        <a
          key={matchIdx}
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-600 hover:text-indigo-800 font-medium underline transition"
        >
          {linkText}
        </a>
      );
    }

    index = matchIdx + matchText.length;
  }

  if (index < text.length) {
    parts.push(text.substring(index));
  }

  return parts;
}
