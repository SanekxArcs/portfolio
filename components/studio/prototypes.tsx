import {ArrowUpRight} from 'lucide-react'
import type {Dictionary} from '@/lib/i18n/dictionaries'
import type {Locale} from '@/lib/i18n/locales'
import type {StudioProject} from '@/lib/studio-content'
import {StudioLink as Link} from './transitions'
import {MotionDisclosure} from './disclosure'
import {MotionText} from './motion-text'

/** Early experiments, kept out of the main grid and listed in one collapsed block. */
export function StudioPrototypes({
  projects,
  locale,
  d,
}: {
  projects: StudioProject[]
  locale: Locale
  d: Dictionary
}) {
  if (!projects.length) return null
  return (
    <section className="studio-prototypes studio-wrap" aria-label={d.prototypes.title}>
      <MotionDisclosure label={`${d.prototypes.title} · ${projects.length}`}>
        <p className="studio-prototypes-intro">
          <MotionText text={d.prototypes.intro} />
        </p>
        <ul className="studio-prototype-list">
          {projects.map((project) => (
            <li key={project.id}>
              <Link href={`/${locale}/work/${project.slug}`} className="studio-prototype-row">
                <span className="studio-prototype-title">{project.title}</span>
                <span className="studio-prototype-text">{project.description}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </MotionDisclosure>
    </section>
  )
}
