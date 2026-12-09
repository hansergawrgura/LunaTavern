export interface MarkdownSegment {
  id: string;
  content: string;
  frozen: boolean;
}

const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Splits markdown into stable paragraph and fenced-code segments for incremental streaming.
 * Tracks opening and closing fences (` ``` ` or `~~~`) so fenced blocks are never split mid-block.
 * When `isStreaming` is true, all segments before the trailing segment are marked `frozen: true`.
 */
export function splitStreamingMarkdownBlocks(
  text: string,
  isStreaming: boolean,
): MarkdownSegment[] {
  if (!text) {
    return [];
  }

  const normalized = text.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const rawBlocks: string[] = [];
  let currentLines: string[] = [];
  let activeFenceChar: '`' | '~' | null = null;
  let activeFenceLen = 0;

  const flushCurrentBlock = () => {
    if (currentLines.length === 0) {
      return;
    }
    const block = currentLines.join('\n');
    if (block.trim().length > 0) {
      rawBlocks.push(block);
    }
    currentLines = [];
  };

  for (const line of lines) {
    if (activeFenceChar !== null) {
      currentLines.push(line);
      const trimmedStart = line.replace(/^ {0,3}/, '');
      const closeCharMatch =
        activeFenceChar === '`'
          ? /^(`{3,})\s*$/.exec(trimmedStart)
          : /^(~{3,})\s*$/.exec(trimmedStart);
      if (closeCharMatch && closeCharMatch[1].length >= activeFenceLen) {
        activeFenceChar = null;
        activeFenceLen = 0;
      }
      continue;
    }

    const openMatch = FENCE_OPEN_RE.exec(line);
    if (openMatch) {
      const fence = openMatch[1];
      const fenceChar = fence[0] as '`' | '~';
      // Per CommonMark, backtick info strings cannot contain backticks.
      const rest = line.slice(openMatch[0].length);
      if (fenceChar === '`' && rest.includes('`')) {
        currentLines.push(line);
        continue;
      }
      activeFenceChar = fenceChar;
      activeFenceLen = fence.length;
      currentLines.push(line);
      continue;
    }

    if (line.trim().length === 0) {
      flushCurrentBlock();
      continue;
    }

    currentLines.push(line);
  }

  flushCurrentBlock();

  return rawBlocks.map((content, index) => ({
    id: `seg-${index}`,
    content,
    frozen: isStreaming ? index < rawBlocks.length - 1 : true,
  }));
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decoratePlainFragment(fragment: string): string {
  const escaped = escapeHtml(fragment);

  // Decorate quoted dialogue first while preserving quote characters.
  const withQuotes = escaped
    .replace(/"([^"\n]+)"/g, '<span class="st-rp-quote">"$1"</span>')
    .replace(/“([^”\n]+)”/g, '<span class="st-rp-quote">“$1”</span>');

  // Decorate single-asterisk roleplay actions without interfering with **bold**.
  return withQuotes.replace(
    /(^|[^*])\*([^\s*][^*\n]*?[^\s*]|[^\s*])\*(?!\*)/g,
    '$1<em class="st-rp-em">$2</em>',
  );
}

/**
 * Safely highlights roleplay `*action*` and `"dialogue"` spans outside inline code spans.
 * Escapes raw HTML characters to prevent unsafe markup injection.
 */
export function decorateRoleplayInline(text: string): string {
  if (!text) {
    return '';
  }

  const parts = text.split(/(`[^`\n]+`)/g);
  return parts
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        return escapeHtml(part);
      }
      return decoratePlainFragment(part);
    })
    .join('');
}

/**
 * Formats a timestamp or date string into a concise relative time label.
 */
export function formatRelativeTime(dateInput?: string | number): string {
  if (dateInput === undefined || dateInput === null || dateInput === '') {
    return '';
  }

  const timestamp =
    typeof dateInput === 'number' ? dateInput : Date.parse(dateInput);
  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) {
    return 'just now';
  }

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) {
    return 'just now';
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    return `${days}d ago`;
  }

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g;

/**
 * Estimates token count quickly using a CJK-aware character heuristic.
 */
export function estimateTokenCount(text: string): number {
  if (!text) {
    return 0;
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }

  const cjkMatches = trimmed.match(CJK_CHAR_RE);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjkCount = trimmed.length - cjkCount;

  return Math.max(1, Math.ceil(cjkCount * 0.7 + nonCjkCount / 4));
}
