import ReactMarkdown from "react-markdown";

const components = {
  h1: ({ node, ...props }) => (
    <h1 className="font-display text-[clamp(2rem,4vw,2.9rem)] leading-[1] tracking-[-0.02em]" {...props} />
  ),
  h2: ({ node, ...props }) => (
    <h2
      className="mt-12 border-t border-border pt-7 font-display text-[clamp(1.4rem,2.4vw,1.9rem)] leading-[1.1] tracking-[-0.01em]"
      {...props}
    />
  ),
  h3: ({ node, ...props }) => <h3 className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-primary" {...props} />,
  p: ({ node, ...props }) => <p className="mt-4 text-[13.5px] leading-[1.8] text-muted-foreground" {...props} />,
  ul: ({ node, ...props }) => <ul className="mt-4 list-disc space-y-2 pl-5 text-[13.5px] leading-[1.8] text-muted-foreground" {...props} />,
  ol: ({ node, ...props }) => <ol className="mt-4 list-decimal space-y-2 pl-5 text-[13.5px] leading-[1.8] text-muted-foreground" {...props} />,
  li: ({ node, ...props }) => <li className="pl-1" {...props} />,
  strong: ({ node, ...props }) => <strong className="font-medium text-foreground" {...props} />,
  a: ({ node, ...props }) => <a className="text-primary underline underline-offset-4" {...props} />,
  hr: ({ node, ...props }) => <hr className="mt-10 border-border" {...props} />,
  pre: ({ node, ...props }) => (
    <pre
      className="mt-5 overflow-x-auto rounded-sm bg-[#0C0C0A] p-5 font-mono text-[11.5px] leading-[1.85] text-[#D8D2C4]"
      {...props}
    />
  ),
  code: ({ node, className, ...props }) =>
    className ? (
      <code className="font-mono" {...props} />
    ) : (
      <code className="rounded-sm bg-black/[0.06] px-1 py-0.5 font-mono text-[12px] text-foreground" {...props} />
    ),
};

export default function InstructionDoc({ markdown }) {
  return (
    <article className="max-w-3xl">
      <ReactMarkdown components={components}>{markdown}</ReactMarkdown>
    </article>
  );
}