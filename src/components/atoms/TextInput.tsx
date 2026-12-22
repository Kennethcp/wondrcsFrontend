import type { InputHTMLAttributes } from 'react'
import { fieldClass } from './fieldStyles'

/**
 * Renders a controlled or uncontrolled text input.
 * @param props - Native input attributes, including value, change handler, accessible label and optional styling.
 */
export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`h-12 ${fieldClass} ${className}`} {...props} />
}
