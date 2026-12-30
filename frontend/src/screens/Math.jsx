import { renderMarkdown } from '../revise/logic/markdown.js'
import 'katex/dist/katex.min.css'

export function MathText({ text, className }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />
}
