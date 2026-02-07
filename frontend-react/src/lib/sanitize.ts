/**
 * HTML sanitization for user-generated content (articles, etc.) to prevent XSS.
 */
import DOMPurify from 'dompurify'

const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'em', 'b', 'i', 'u', 's', 'sub', 'sup',
  'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'blockquote', 'code', 'pre', 'img', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'hr', 'details', 'summary', 'span', 'div', 'figure', 'figcaption',
  'mark', 'del', 'ins',
]

const ALLOWED_ATTR = [
  'href', 'src', 'alt', 'class', 'style', 'target', 'rel',
  'width', 'height', 'id', 'title', 'data-type', 'data-id',
]

/**
 * Sanitizes HTML string for safe rendering with dangerouslySetInnerHTML.
 * Use for article content and any user-generated HTML.
 */
export function sanitizeHtml(html: string): string {
  if (typeof html !== 'string') return ''
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ADD_ATTR: ['target'],
  })
}
