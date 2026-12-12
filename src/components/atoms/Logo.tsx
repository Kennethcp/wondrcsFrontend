import logoColor from '../../assets/logo-wondr.svg'
import logoWhite from '../../assets/logo-wondr-white.svg'

export function Logo({ variant = 'color', className = '' }: { variant?: 'color' | 'white'; className?: string }) {
  return <img src={variant === 'white' ? logoWhite : logoColor} alt="wondr by BNI" className={className} />
}
