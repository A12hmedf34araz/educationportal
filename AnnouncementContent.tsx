import { useRef, useEffect, type KeyboardEvent } from 'react';
import { Bold, Underline } from 'lucide-react';

// Safely render announcement content as HTML (bold/underline spans only).
// We sanitize by stripping everything except <b>,<strong>,<u>,<span> tags
// that we generate ourselves via the toolbar.
export function AnnouncementContentDisplay({ content, className }: { content: string; className?: string }) {
  return (
    <p
      className={className}
      style={{ textAlign: 'justify', overflowY: 'auto', wordBreak: 'break-word', overflowWrap: 'anywhere' }}
      dangerouslySetInnerHTML={{ __html: sanitizeAnnouncementHtml(content) }}
    />
  );
}

export function sanitizeAnnouncementHtml(html: string): string {
  // Allow only b, strong, u, i, em, span, br tags; strip everything else.
  // First normalize newlines to <br>, then escape all HTML, then selectively
  // re-allow our safe tags (with or without attributes).
  const withBreaks = html.replace(/\n/g, '<br>');
  const escaped = withBreaks
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Re-allow opening, closing, and self-closing versions of our safe tags.
  // Matches: <b>, </b>, <strong>, </strong>, <u>, </u>, <i>, </i>, <em>, </em>,
  // <span ...>, </span>, <br>, <br/>, <br />
  return escaped
    .replace(/&lt;(\/?)(b|strong|u|i|em|span)(\s[^&]*?)?&gt;/g, '<$1$2$3>')
    .replace(/&lt;br\s*\/?&gt;/g, '<br />')
    // Strip any remaining escaped tags (e.g. <div>, <p>) so they don't
    // show up as literal text like "<div>" in the popup.
    .replace(/&lt;[^&]*?&gt;/g, '');
}

// Convert stored HTML into a form safe to load into a contenteditable element.
// Reverses the escaping done for storage so the editor shows real formatting.
function htmlForEditor(html: string): string {
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// A contenteditable editor with a bold/underline toolbar.
// Formatting is applied visually (no raw <b>/<u> tags shown), and clicking
// a toolbar button again toggles the formatting off.
export function AnnouncementContentEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Load stored HTML into the editor once, and whenever the external value
  // changes due to an edit/load (not our own typing).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const current = el.innerHTML;
    const incoming = htmlForEditor(value);
    if (current !== incoming) {
      el.innerHTML = incoming;
    }
  }, [value]);

  const sync = () => {
    const el = ref.current;
    if (!el) return;
    onChange(el.innerHTML);
  };

  const exec = (cmd: 'bold' | 'underline') => {
    ref.current?.focus();
    document.execCommand(cmd, false);
    sync();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'b') { e.preventDefault(); exec('bold'); }
      else if (e.key === 'u') { e.preventDefault(); exec('underline'); }
    }
  };

  const handleInput = () => {
    // Clear placeholder state when there is content.
    const el = ref.current;
    if (!el) return;
    if (el.textContent?.trim() === '' && el.innerHTML !== '') {
      el.innerHTML = '';
    }
    sync();
  };

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); exec('bold'); }}
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--surface-2)] hover:bg-[var(--primary)] hover:text-white text-muted transition-all"
          title="Bold (Ctrl+B)"
        >
          <Bold size={15} />
        </button>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); exec('underline'); }}
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--surface-2)] hover:bg-[var(--primary)] hover:text-white text-muted transition-all"
          title="Underline (Ctrl+U)"
        >
          <Underline size={15} />
        </button>
        <span className="text-xs text-muted ml-1">Select text then click to format. Click again to remove.</span>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onBlur={sync}
        data-placeholder={placeholder}
        className="input min-h-[120px] resize-y py-2 px-3 overflow-y-auto whitespace-pre-wrap break-words"
        style={{ cursor: 'text' }}
      />
    </div>
  );
}
