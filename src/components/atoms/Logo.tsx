import logoColor from '../../assets/logo-wondr.svg'
import logoWhite from '../../assets/logo-wondr-white.svg'

/**
 * Renders the workspace brand logo.
 * @param props - Color or white variant and optional display sizing classes.
 */
export function Logo({ variant = 'color', className = '' }: { variant?: 'color' | 'white'; className?: string }) {
  return <img src={variant === 'white' ? logoWhite : logoColor} alt="wondr by BNI" className={className} />
}
