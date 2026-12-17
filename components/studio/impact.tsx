'use client'

import {useRef} from 'react'
import {useInView} from 'motion/react'
import NumberFlow from '@number-flow/react'
import type {Dictionary} from '@/lib/i18n/dictionaries'
import {MotionText, useStudioReducedMotion} from './motion-text'

type Stat = Dictionary['impact']['stats'][number]

/** Counts up once when the figures scroll into view; reduced motion shows the final value. */
function StatValue({stat, show}: {stat: Stat; show: boolean}) {
  const reduced = useStudioReducedMotion()
  // "display" holds the number as {n} with its unit around it, e.g. "€{n}k+".
  const [prefix, suffix = ''] = stat.display.split('{n}')
  return (
    <NumberFlow
      className="studio-impact-number"
      aria-hidden="true"
      value={show || reduced ? stat.value : 0}
      prefix={prefix || undefined}
      suffix={suffix || undefined}
      animated={!reduced}
      format={{useGrouping: false}}
      transformTiming={{duration: 1100, easing: 'cubic-bezier(.22,1,.36,1)'}}
      spinTiming={{duration: 1100, easing: 'cubic-bezier(.22,1,.36,1)'}}
    />
  )
}

export function StudioImpact({d}: {d: Dictionary}) {
  const ref = useRef<HTMLDListElement>(null)
  const inView = useInView(ref, {once: true, margin: '0px 0px -15% 0px'})
  return (
    <section
      className="studio-impact studio-wrap"
      aria-labelledby="studio-impact-title"
    >
      <div className="studio-impact-heading" data-reveal>
        <p className="studio-eyebrow">
          <MotionText text={d.impact.label} />
        </p>
        <h2 id="studio-impact-title">
          <MotionText text={d.impact.title} />
        </h2>
        <p className="studio-section-intro">
          <MotionText text={d.impact.intro} />
        </p>
      </div>
      <dl className="studio-impact-grid" ref={ref}>
        {d.impact.stats.map((stat) => (
          <div key={stat.label} className="studio-impact-item">
            <dt>
              <MotionText text={stat.label} />
            </dt>
            <dd>
              <StatValue stat={stat} show={inView} />
              <span className="sr-only">{stat.display.replace('{n}', String(stat.value))}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
