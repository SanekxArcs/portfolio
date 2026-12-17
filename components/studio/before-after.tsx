'use client'

import {useId, useState} from 'react'
import Image from 'next/image'
import {MotionText} from './motion-text'

export type Comparison = {
  label: string
  caption: string
  before: string
  after: string
  /** Shown as a note when the change is not submitted yet. */
  status?: string
}

/**
 * Before/after screenshots of the same screen. Drag (or use the arrow keys on) the
 * divider: the left side shows "before", the right side "after".
 */
export function BeforeAfter({
  items,
  beforeLabel,
  afterLabel,
  sliderLabel,
}: {
  items: Comparison[]
  beforeLabel: string
  afterLabel: string
  sliderLabel: string
}) {
  const [active, setActive] = useState(0)
  const [position, setPosition] = useState(50)
  const id = useId()
  const item = items[active]
  return (
    <div className="before-after">
      <div className="before-after-tabs" role="tablist" aria-label={sliderLabel}>
        {items.map((entry, index) => (
          <button
            key={entry.label}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={index === active}
            aria-controls={`${id}-panel`}
            onClick={() => {
              setActive(index)
              setPosition(50)
            }}
          >
            <MotionText text={entry.label} />
          </button>
        ))}
      </div>
      <div
        className="before-after-frame"
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${active}`}
        style={{'--split': `${position}%`} as React.CSSProperties}
      >
        <Image
          src={item.after}
          alt={`${item.label}: ${afterLabel}`}
          fill
          unoptimized
          sizes="(max-width: 860px) 92vw, 760px"
          className="before-after-image"
        />
        <div className="before-after-before">
          <Image
            src={item.before}
            alt={`${item.label}: ${beforeLabel}`}
            fill
            unoptimized
            sizes="(max-width: 860px) 92vw, 760px"
            className="before-after-image"
          />
        </div>
        <span className="before-after-tag is-before">{beforeLabel}</span>
        <span className="before-after-tag is-after">{afterLabel}</span>
        <span className="before-after-divider" aria-hidden="true">
          <span />
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label={sliderLabel}
          aria-valuetext={`${position}% ${beforeLabel}`}
          className="before-after-range"
        />
      </div>
      <p className="before-after-caption">
        {item.status && <span className="before-after-status">{item.status}</span>}
        <MotionText text={item.caption} />
      </p>
    </div>
  )
}
