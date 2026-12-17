import {ArrowUpRight} from 'lucide-react'
import type {Dictionary} from '@/lib/i18n/dictionaries'
import {MotionText} from './motion-text'
import {BeforeAfter} from './before-after'

/** Contributions to other people's projects: what was accepted and how many people use it. */
export function StudioOpenSource({d}: {d: Dictionary}) {
  const s = d.openSource
  return (
    <section
      className="studio-open-source studio-wrap"
      aria-labelledby="studio-open-source-title"
    >
      <div className="studio-open-source-heading" data-reveal>
        <p className="studio-eyebrow">
          <MotionText text={s.label} />
        </p>
        <h2 id="studio-open-source-title">
          <MotionText text={s.title} />
        </h2>
        <p className="studio-section-intro">
          <MotionText text={s.intro} />
        </p>
      </div>
      <div className="studio-open-source-grid">
        {s.items.map((item) => (
          <article
            key={item.name}
            className={`studio-open-source-card${'compare' in item && item.compare ? ' has-compare' : ''}`}
            data-reveal
          >
            <div className="studio-open-source-body">
              <header>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="studio-open-source-name"
                >
                  <h3>{item.name}</h3>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
                <p className="studio-open-source-about">
                  <MotionText text={item.about} />
                </p>
              </header>
              <dl className="studio-open-source-stats">
                {item.stats.map((stat) => (
                  <div key={stat.label}>
                    <dt>
                      <MotionText text={stat.label} />
                    </dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="studio-open-source-text">
                <MotionText text={item.text} />
              </p>
              <ul className="studio-open-source-links">
                {item.links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>
                        <MotionText text={link.label} />
                      </span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            {'compare' in item && item.compare && (
              <BeforeAfter
                items={item.compare}
                beforeLabel={s.beforeLabel}
                afterLabel={s.afterLabel}
                sliderLabel={s.sliderLabel}
              />
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
