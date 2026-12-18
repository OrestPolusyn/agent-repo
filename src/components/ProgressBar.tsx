import type { ReactNode } from 'react'

interface ProgressBarProps {
  /** Progress in percent, 0–100. */
  value: number
  label: string
  detail?: string
  children?: ReactNode
}

export function ProgressBar({ value, label, detail, children }: ProgressBarProps) {
  return (
    <div className="progress">
      <div className="progress__header">
        <span className="progress__label">{label}</span>
        <span className="progress__value">{value}%</span>
      </div>
      <div
        className="progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
      >
        <div className="progress__fill" style={{ width: `${value}%` }} />
      </div>
      {detail && <p className="progress__detail">{detail}</p>}
      {children}
    </div>
  )
}
