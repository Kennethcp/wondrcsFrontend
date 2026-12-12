import type { InputHTMLAttributes } from 'react'
import { fieldClass } from './fieldStyles'

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`h-12 ${fieldClass} ${className}`} {...props} />
}
