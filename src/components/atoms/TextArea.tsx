import type { TextareaHTMLAttributes } from 'react'
import { fieldClass } from './fieldStyles'

/**
 * Renders a multi-line input with the shared field styling.
 * @param props - Native textarea attributes, including value, length limit, accessibility and optional styling.
 */
export function TextArea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`resize-none rounded-2xl py-3.5 ${fieldClass} ${className}`} {...props} />
}
