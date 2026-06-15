import { memo } from "react"
import ReactMarkdownComponent, { Options } from "react-markdown"
import rehypeRaw from "rehype-raw"

export const ReactMarkdown = memo(function ReactMarkdown(
  props: Omit<Options, "children"> & {
    children: string
    containerClassName?: string
  }
) {
  const { containerClassName, ...restOfProps } = props
  return (
    <div
      id="markdown-content"
      className={`not-prose ${containerClassName || ""}`}
    >
      <ReactMarkdownComponent
        rehypePlugins={[rehypeRaw]}
        components={{
          a: ({ children, href }) => (
            <a
              className="text-primary underline underline-offset-4"
              href={href}
              rel="noreferrer"
              target="_blank"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-border pl-4 leading-7 text-muted-foreground italic">
              {children}
            </blockquote>
          ),
          h2: ({ children }) => (
            <h2 className="text-2xl font-medium tracking-tight">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xl font-medium tracking-tight">{children}</h3>
          ),
          li: ({ children }) => (
            <li className="ml-5 text-muted-foreground">{children}</li>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal leading-7">{children}</ol>
          ),
          p: ({ children }) => (
            <p className="line-clamp-3 leading-6 text-muted-foreground">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          ul: ({ children }) => (
            <ul className="mt-4 list-disc leading-7">{children}</ul>
          ),
        }}
        {...restOfProps}
      />
    </div>
  )
})
