import {
  Children,
  Fragment,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
} from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { splitStreamingMarkdownBlocks } from '../../lib/formatters';
import { CodeBlock } from './CodeBlock';

export interface StreamingMarkdownProps {
  content: string;
  isStreaming?: boolean;
  className?: string;
}

const REMARK_PLUGINS = [remarkGfm];
const QUOTE_PATTERN = /("[^"\n]+"|“[^”\n]+”)/g;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Normalizes and validates link URLs, neutralizing unsafe schemes like `javascript:`.
 */
function sanitizeUrl(rawUrl?: string | null): string {
  if (!rawUrl) {
    return '';
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }

  // Allow relative paths and fragment anchors directly.
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed, 'https://localhost');
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

function extractTextContent(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextContent).join('');
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }
  return '';
}

function renderQuotedTextSegment(text: string, keyPrefix: string): ReactNode {
  const parts = text.split(QUOTE_PATTERN);
  if (parts.length <= 1) {
    return text;
  }

  return parts.map((part, idx) => {
    if (!part) {
      return null;
    }
    const isQuoted =
      (part.startsWith('"') && part.endsWith('"') && part.length >= 2) ||
      (part.startsWith('“') && part.endsWith('”') && part.length >= 2);
    if (isQuoted) {
      return (
        <span
          key={`${keyPrefix}-q-${idx}`}
          className="st-rp-quote text-[var(--st-text-quote)]"
        >
          {part}
        </span>
      );
    }
    return <Fragment key={`${keyPrefix}-t-${idx}`}>{part}</Fragment>;
  });
}

function decorateRoleplayChildren(children: ReactNode, prefix = 'rp'): ReactNode {
  return Children.map(children, (child, index) => {
    if (typeof child === 'string') {
      return renderQuotedTextSegment(child, `${prefix}-${index}`);
    }
    return child;
  });
}

const MARKDOWN_COMPONENTS: Components = {
  p: ({ children, ...props }) => (
    <p {...props} className="my-2 leading-relaxed first:mt-0 last:mb-0">
      {decorateRoleplayChildren(children, 'p')}
    </p>
  ),
  em: ({ children, ...props }) => (
    <em {...props} className="st-rp-em text-[var(--st-text-em)] italic">
      {decorateRoleplayChildren(children, 'em')}
    </em>
  ),
  strong: ({ children, ...props }) => (
    <strong {...props} className="font-semibold text-[var(--st-text-primary)]">
      {decorateRoleplayChildren(children, 'strong')}
    </strong>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      {...props}
      className="my-2.5 border-l-2 border-[var(--st-border-strong)] pl-3 text-[var(--st-text-secondary)]"
    >
      {children}
    </blockquote>
  ),
  ul: ({ children, ...props }) => (
    <ul {...props} className="my-2 list-disc space-y-1 pl-5">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol {...props} className="my-2 list-decimal space-y-1 pl-5">
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li {...props} className="leading-relaxed">
      {decorateRoleplayChildren(children, 'li')}
    </li>
  ),
  h1: ({ children, ...props }) => (
    <h1
      {...props}
      className="mt-4 mb-2 text-[length:var(--st-text-xl)] font-semibold text-[var(--st-text-primary)] first:mt-0"
    >
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2
      {...props}
      className="mt-3.5 mb-2 text-[length:var(--st-text-lg)] font-semibold text-[var(--st-text-primary)] first:mt-0"
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3
      {...props}
      className="mt-3 mb-1.5 text-[length:var(--st-text-base)] font-semibold text-[var(--st-text-primary)] first:mt-0"
    >
      {children}
    </h3>
  ),
  hr: (props) => (
    <hr {...props} className="my-3 border-[var(--st-border-subtle)]" />
  ),
  a: ({ href, children, ...props }) => {
    const safeHref = sanitizeUrl(href);
    if (!safeHref) {
      return <span className="text-[var(--st-text-secondary)]">{children}</span>;
    }
    const isExternal = /^https?:\/\//i.test(safeHref);
    return (
      <a
        {...props}
        href={safeHref}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className="text-[var(--st-accent)] underline underline-offset-2 transition-colors hover:text-[var(--st-accent-hover)]"
      >
        {children}
      </a>
    );
  },
  img: ({ src, alt, ...props }) => {
    const safeSrc = typeof src === 'string' ? sanitizeUrl(src) : '';
    if (!safeSrc) {
      return null;
    }
    return (
      <img
        {...props}
        src={safeSrc}
        alt={alt ?? ''}
        loading="lazy"
        className="my-2 max-h-96 max-w-full rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] object-contain"
      />
    );
  },
  table: ({ children, ...props }) => (
    <div className="my-3 overflow-x-auto rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)]">
      <table
        {...props}
        className="w-full border-collapse text-left text-[length:var(--st-text-sm)]"
      >
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }) => (
    <th
      {...props}
      className="border-b border-[var(--st-border-subtle)] bg-[var(--st-bg-elevated)] px-3 py-2 font-semibold text-[var(--st-text-primary)]"
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td
      {...props}
      className="border-b border-[var(--st-border-subtle)] px-3 py-2 text-[var(--st-text-secondary)]"
    >
      {decorateRoleplayChildren(children, 'td')}
    </td>
  ),
  pre: ({ children }) => {
    const firstChild = Array.isArray(children) ? children[0] : children;
    if (isValidElement(firstChild)) {
      const codeElement = firstChild as ReactElement<{
        className?: string;
        children?: ReactNode;
      }>;
      const className = codeElement.props.className ?? '';
      const langMatch = /language-([^\s]+)/.exec(className);
      const language = langMatch ? langMatch[1] : undefined;
      const rawCode = extractTextContent(codeElement.props.children).replace(
        /\n$/,
        '',
      );
      return <CodeBlock code={rawCode} language={language} />;
    }
    return <CodeBlock code={extractTextContent(children)} />;
  },
  code: ({ className, children, ...props }) => (
    <code
      {...props}
      className={`rounded-[var(--st-radius-xs)] bg-[var(--st-bg-elevated)] px-1.5 py-0.5 font-[family-name:var(--st-font-mono)] text-[0.9em] text-[var(--st-text-primary)] ${className ?? ''}`.trim()}
    >
      {children}
    </code>
  ),
};

interface SegmentProps {
  content: string;
  frozen: boolean;
}

const FrozenMarkdownSegment = memo(
  function FrozenMarkdownSegment({ content }: SegmentProps) {
    return (
      <Markdown
        remarkPlugins={REMARK_PLUGINS}
        urlTransform={sanitizeUrl}
        components={MARKDOWN_COMPONENTS}
      >
        {content}
      </Markdown>
    );
  },
  (prev, next) => prev.frozen && next.frozen && prev.content === next.content,
);

/**
 * Block-incremental streaming Markdown renderer with memoized completed blocks,
 * sticky-header fenced code blocks, safe link sanitization, and roleplay styling.
 */
export function StreamingMarkdown({
  content,
  isStreaming = false,
  className = '',
}: StreamingMarkdownProps) {
  const segments = splitStreamingMarkdownBlocks(content, isStreaming);

  if (segments.length === 0) {
    if (!isStreaming) {
      return null;
    }
    return (
      <div
        className={`st-markdown flex items-center gap-1.5 py-1 text-[length:var(--st-text-sm)] text-[var(--st-text-muted)] ${className}`.trim()}
        aria-label="Generating response"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--st-accent)]" />
        <span>Generating...</span>
      </div>
    );
  }

  return (
    <div
      className={`st-markdown space-y-2 break-words text-[length:var(--st-text-base)] text-[var(--st-text-primary)] ${className}`.trim()}
    >
      {segments.map((segment) => (
        <FrozenMarkdownSegment
          key={segment.id}
          content={segment.content}
          frozen={segment.frozen}
        />
      ))}
    </div>
  );
}
