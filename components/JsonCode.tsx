'use client'

import { Highlight, themes } from 'prism-react-renderer'

type Props = {
  code: string
  language?: string
  className?: string
}

export function JsonCode({ code, language = 'json', className = '' }: Props) {
  return (
    <Highlight theme={themes.nightOwl} code={code.trim()} language={language}>
      {({ className: hl, style, tokens, getLineProps, getTokenProps }) => (
        <pre
          className={`${hl} overflow-x-auto rounded-lg border border-[#2A2A2A] bg-[#0f0f0f] p-4 text-xs ${className}`}
          style={style}
        >
          {tokens.map((line, i) => (
            <div key={i} {...getLineProps({ line })}>
              {line.map((token, key) => (
                <span key={key} {...getTokenProps({ token })} />
              ))}
            </div>
          ))}
        </pre>
      )}
    </Highlight>
  )
}
