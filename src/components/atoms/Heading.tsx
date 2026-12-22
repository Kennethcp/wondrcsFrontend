import type { ReactNode } from 'react'

const SIZES = {
  sm: 'text-[15px] leading-5.5',
  md: 'text-base leading-5.5',
  lg: 'text-lg leading-6',
  xl: 'text-[22px] leading-7.5',
  '2xl': 'text-2xl leading-8',
  display: 'text-[30px] leading-9.5',
} as const

/**
 * Renders a heading with the shared type scale.
 * @param props - Semantic heading level, display size, optional ID, styling and content.
 */
export function Heading({
  as: Tag = 'h2',
  size = 'md',
  id,
  className = '',
  children,
}: {
  as?: 'h1' | 'h2' | 'h3'
  size?: keyof typeof SIZES
  id?: string
  className?: string
  children: ReactNode
}) {
  return (
    <Tag id={id} className={`font-bold ${SIZES[size]} ${className}`}>
      {children}
    </Tag>
  )
}
