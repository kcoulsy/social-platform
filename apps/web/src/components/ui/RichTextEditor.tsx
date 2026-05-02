import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Markdown } from "tiptap-markdown";
import { useEffect } from "react";
import {
  Bold,
  Italic,
  Code,
  SquareCode,
  Quote,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Link2,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  maxLength?: number;
  minRows?: number;
  disabled?: boolean;
}

interface ToolbarButtonProps {
  onClick: () => void;
  isActive?: boolean;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ onClick, isActive, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-6 w-6 items-center justify-center rounded text-xs transition-colors ${
        isActive
          ? "bg-primary/15 text-primary"
          : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-4 w-px bg-foreground/10" />;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  maxLength,
  minRows = 4,
  disabled = false,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        horizontalRule: false,
        strike: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer nofollow" },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "Write something…" }),
      Markdown.configure({ html: false, tightLists: true, transformPastedText: true }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange((editor.storage as any).markdown.getMarkdown()),
    editable: !disabled,
  });

  useEffect(() => {
    if (!editor) return;
    const current = (editor.storage as any).markdown.getMarkdown();
    if (current !== value) editor.commands.setContent(value);
  }, [value, editor]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  const charCount = editor ? (editor.storage as any).markdown.getMarkdown().length : 0;
  const nearLimit = maxLength !== undefined && charCount >= maxLength * 0.9;

  function handleLink() {
    if (!editor) return;
    if (editor.isActive("link")) {
      editor.commands.unsetLink();
    } else {
      const href = window.prompt("Enter URL:");
      if (href) editor.commands.setLink({ href });
    }
  }

  return (
    <div className="rounded-md bg-card/40 ring-1 ring-foreground/10 transition-colors focus-within:ring-primary/40">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-foreground/8 px-2 py-1.5">
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          isActive={editor?.isActive("heading", { level: 2 })}
          title="Heading 2"
        >
          <Heading2 size={13} />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          isActive={editor?.isActive("heading", { level: 3 })}
          title="Heading 3"
        >
          <Heading3 size={13} />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleBold().run()}
          isActive={editor?.isActive("bold")}
          title="Bold"
        >
          <Bold size={13} />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          isActive={editor?.isActive("italic")}
          title="Italic"
        >
          <Italic size={13} />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleCode().run()}
          isActive={editor?.isActive("code")}
          title="Inline code"
        >
          <Code size={13} />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          isActive={editor?.isActive("codeBlock")}
          title="Code block"
        >
          <SquareCode size={13} />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          isActive={editor?.isActive("blockquote")}
          title="Blockquote"
        >
          <Quote size={13} />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          isActive={editor?.isActive("bulletList")}
          title="Bullet list"
        >
          <List size={13} />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          isActive={editor?.isActive("orderedList")}
          title="Ordered list"
        >
          <ListOrdered size={13} />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          onClick={handleLink}
          isActive={editor?.isActive("link")}
          title="Link"
        >
          <Link2 size={13} />
        </ToolbarButton>
      </div>

      <EditorContent
        editor={editor}
        className="rte-content px-3 py-2 text-sm text-foreground"
        style={{ minHeight: `${minRows * 1.6}rem` }}
      />

      {maxLength !== undefined && (
        <div
          className={`px-3 pb-1.5 text-right text-[11px] tabular-nums transition-colors ${
            nearLimit ? "text-destructive" : "text-muted-foreground/50"
          }`}
        >
          {charCount} / {maxLength}
        </div>
      )}
    </div>
  );
}
