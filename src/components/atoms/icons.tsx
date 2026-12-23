import type { SVGProps } from 'react'

// Icons exported from Dashboard.figcraft (at-icons, iconamoon, nrk, akar-icons, bi).
// They draw in `currentColor`, so set the colour with a text-* class.

type IconProps = SVGProps<SVGSVGElement>

/** @param props - SVG display and accessibility attributes for the mic mute icon. */
export function MicMuteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...props}>
      <path
        transform="translate(1 0)"
        d="M3.125 5.957C3.299 6.67 3.665 7.321 4.183 7.839C4.702 8.358 5.353 8.724 6.065 8.897L8.081 10.912L8.008 10.927C8.011 10.955 8.012 10.984 8.012 11.012L8.012 12.012L9.012 12.012C9.278 12.012 9.532 12.118 9.719 12.305C9.907 12.493 10.012 12.747 10.012 13.012C10.012 13.278 9.907 13.532 9.719 13.719C9.532 13.907 9.278 14.012 9.012 14.012L5.012 14.012C4.747 14.012 4.493 13.907 4.305 13.719C4.118 13.532 4.012 13.278 4.012 13.012C4.012 12.747 4.118 12.493 4.305 12.305C4.493 12.118 4.747 12.012 5.012 12.012L6.012 12.012L6.012 11.012C6.012 10.984 6.014 10.955 6.016 10.927C4.618 10.692 3.348 9.969 2.432 8.886C1.516 7.803 1.013 6.431 1.012 5.012C1.012 4.861 1.047 4.712 1.113 4.575C1.179 4.439 1.275 4.32 1.394 4.226L3.125 5.957ZM7.012 0.012C7.808 0.012 8.571 0.328 9.134 0.891C9.696 1.454 10.012 2.217 10.012 3.012L10.012 5.012C10.012 5.99 9.542 6.855 8.817 7.402L9.529 8.115C9.992 7.741 10.366 7.269 10.622 6.732C10.879 6.195 11.012 5.607 11.012 5.012C11.012 4.747 11.118 4.493 11.305 4.305C11.493 4.118 11.747 4.012 12.012 4.012C12.278 4.012 12.532 4.118 12.719 4.305C12.907 4.493 13.012 4.747 13.012 5.012C13.013 5.87 12.829 6.717 12.472 7.497C12.116 8.277 11.596 8.971 10.947 9.532L13.719 12.305C13.815 12.398 13.891 12.508 13.943 12.63C13.996 12.752 14.023 12.883 14.025 13.016C14.026 13.149 14 13.28 13.95 13.403C13.9 13.526 13.826 13.638 13.732 13.732C13.638 13.826 13.526 13.9 13.403 13.95C13.28 14 13.149 14.026 13.016 14.025C12.883 14.023 12.752 13.996 12.63 13.943C12.508 13.891 12.398 13.815 12.305 13.719L0.305 1.719C0.21 1.627 0.134 1.517 0.081 1.395C0.029 1.273 0.001 1.141 0 1.009C-0.001 0.876 0.024 0.744 0.074 0.621C0.125 0.498 0.199 0.387 0.293 0.293C0.387 0.199 0.498 0.125 0.621 0.074C0.744 0.024 0.876 -0.001 1.009 0C1.141 0.001 1.273 0.029 1.395 0.081C1.517 0.134 1.627 0.21 1.719 0.305L4.037 2.623C4.132 1.901 4.486 1.238 5.033 0.758C5.58 0.277 6.284 0.012 7.012 0.012Z"
      />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the restart icon. */
export function RestartIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path
        transform="translate(2 2)"
        d="M6 0C7.415 0 8.785 0.5 9.867 1.413C10.95 2.325 11.674 3.59 11.914 4.985C12.153 6.38 11.891 7.815 11.175 9.036C10.459 10.257 9.334 11.185 8 11.657C6.666 12.129 5.207 12.113 3.883 11.614C2.559 11.115 1.453 10.163 0.763 8.928C0.072 7.692 -0.159 6.253 0.109 4.863C0.377 3.473 1.128 2.223 2.229 1.333"
      />
      <path transform="translate(2 3)" d="M0 0L2.667 0L2.667 2.667" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the arrow dropdown icon. */
export function ArrowDropdownIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 15L17 10L7 10Z" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the clock icon. */
export function ClockIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M15 16L12.586 13.586C12.211 13.211 12 12.702 12 12.172L12 6" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the person circle icon. */
export function PersonCircleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 68 68" fill="currentColor" aria-hidden="true" {...props}>
      <circle cx="34" cy="25.5" r="12.75" />
      <path
        fillRule="evenodd"
        d="M0 34C0 24.983 3.582 16.335 9.958 9.958C16.335 3.582 24.983 0 34 0C43.017 0 51.665 3.582 58.042 9.958C64.418 16.335 68 24.983 68 34C68 43.017 64.418 51.665 58.042 58.042C51.665 64.418 43.017 68 34 68C24.983 68 16.335 64.418 9.958 58.042C3.582 51.665 0 43.017 0 34ZM34 4.25C28.398 4.25 22.909 5.833 18.166 8.815C13.423 11.797 9.619 16.057 7.191 21.106C4.763 26.155 3.81 31.787 4.441 37.354C5.073 42.921 7.263 48.196 10.761 52.572C13.779 47.71 20.421 42.5 34 42.5C47.579 42.5 54.217 47.706 57.239 52.572C60.737 48.196 62.927 42.921 63.559 37.354C64.19 31.787 63.237 26.155 60.809 21.106C58.381 16.057 54.577 11.797 49.834 8.815C45.091 5.833 39.602 4.25 34 4.25Z"
      />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the bell icon. */
export function BellIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

/** 24×24 outline icon drawn with a 2px round stroke. */
function StrokeIcon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the phone icon. */
export function PhoneIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the check circle icon. */
export function CheckCircleIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the escalate icon. */
export function EscalateIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the download icon. */
export function DownloadIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the search icon. */
export function SearchIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the star icon. */
export function StarIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the play icon. */
export function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the pause icon. */
export function PauseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <rect x="6" y="4" width="4.5" height="16" rx="1" />
      <rect x="13.5" y="4" width="4.5" height="16" rx="1" />
    </svg>
  )
}

const strokeIcon = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

/** @param props - SVG display and accessibility attributes for the mic icon. */
export function MicIcon(props: IconProps) {
  return (
    <svg {...strokeIcon} {...props}>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the speaker icon. */
export function SpeakerIcon(props: IconProps) {
  return (
    <svg {...strokeIcon} {...props}>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the wifi icon. */
export function WifiIcon(props: IconProps) {
  return (
    <svg {...strokeIcon} {...props}>
      <path d="M2 8.8a15 15 0 0 1 20 0M5 12.6a10 10 0 0 1 14 0M8.5 16.3a5 5 0 0 1 7 0" />
      <circle cx="12" cy="20" r="0.8" fill="currentColor" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the check icon. */
export function CheckIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 12 8"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M1 4l3 3 7-6" />
    </svg>
  )
}

/** Small × drawn as paths so it sits exactly in the middle of a round badge (a text "×" follows the font baseline). */
/** @param props - SVG display and accessibility attributes for the cross icon. */
export function CrossIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 8 8"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M1 1l6 6M7 1L1 7" />
    </svg>
  )
}

/** @param props - SVG display and accessibility attributes for the expand icon. */
export function ExpandIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the collapse icon. */
export function CollapseIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the lock icon. */
export function LockIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <rect x="3" y="10.5" width="18" height="11" rx="2.5" />
      <path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5" />
    </StrokeIcon>
  )
}

/** @param props - SVG display and accessibility attributes for the payment card icon. */
export function PaymentCardIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <rect x="2" y="4.5" width="20" height="15" rx="2.5" />
      <path d="M2 9.5h20" />
    </StrokeIcon>
  )
}

/** Six dots: the part of a floating panel to drag. */
/** @param props - SVG display and accessibility attributes for the grip icon. */
export function GripIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 10 16" fill="currentColor" aria-hidden="true" {...props}>
      {[1.5, 8, 14.5].flatMap((cy) => [1.5, 8.5].map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" />))}
    </svg>
  )
}
