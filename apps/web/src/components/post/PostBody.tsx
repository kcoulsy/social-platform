import DOMPurify from "isomorphic-dompurify";
import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ html: false, linkify: true, breaks: false });

export function MarkdownBody({ source }: { source: string }) {
  const dirty = md.render(source);
  const clean = DOMPurify.sanitize(dirty, { USE_PROFILES: { html: true } });
  return (
    <div
      className="prose prose-invert max-w-none text-sm"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitized by DOMPurify
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
