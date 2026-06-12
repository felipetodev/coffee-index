import { memo } from "react"
import ReactMarkdownComponent, { Options } from "react-markdown"

export const ReactMarkdown = memo(function ReactMarkdown(
  props: Omit<Options, "children"> & { children: string }
) {
  return (
    <ReactMarkdownComponent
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
          <blockquote className="mt-4 max-w-3xl border-l-2 border-border pl-4 leading-7 text-muted-foreground italic">
            {children}
          </blockquote>
        ),
        h2: ({ children }) => (
          <h2 className="mt-6 max-w-3xl text-2xl font-medium tracking-tight">
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3 className="mt-5 max-w-3xl text-xl font-medium tracking-tight">
            {children}
          </h3>
        ),
        li: ({ children }) => (
          <li className="ml-5 text-muted-foreground">{children}</li>
        ),
        ol: ({ children }) => (
          <ol className="mt-4 max-w-3xl list-decimal space-y-2 leading-7">
            {children}
          </ol>
        ),
        p: ({ children }) => (
          <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
            {children}
          </p>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-foreground">{children}</strong>
        ),
        ul: ({ children }) => (
          <ul className="mt-4 max-w-3xl list-disc space-y-2 leading-7">
            {children}
          </ul>
        ),
      }}
      {...props}
    />
  )
})
