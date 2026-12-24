import {MotionText} from '@/components/studio/motion-text'
import {StudioLink as Link} from '@/components/studio/transitions'
import {ProjectPreview} from './project-preview'
import {ArrowUpRight, LockKeyhole} from 'lucide-react'
import type {StudioProject} from '@/lib/studio-content'
import type {Locale} from '@/lib/i18n/locales'
import type {Dictionary} from '@/lib/i18n/dictionaries'

export function ProjectCard({
  project,
  locale,
  d,
  large = false,
  heading: Heading = 'h3',
  priority = false,
}: {
  project: StudioProject
  locale: Locale
  d: Dictionary
  large?: boolean
  heading?: 'h2' | 'h3'
  /** The first card in view is the largest paint: load its capture eagerly. */
  priority?: boolean
}) {
  const title = project.nda ? d.work.ndaTitle : project.title
  return (
    <article
      className={`studio-project-card ${large ? 'project-wide' : ''}`}
      data-reveal
    >
      <Link
        href={`/${locale}/work/${project.slug}`}
        className={`studio-project-image project-tone-${project.id}`}
        aria-label={`${d.work.view}: ${title}`}
      >
        {project.imageUrls?.[0] && !project.nda ? (
          <ProjectPreview project={project} d={d} priority={priority} />
        ) : (
          <div className="project-private-art">
            <LockKeyhole size={48} strokeWidth={1} />
            <span>
              <MotionText text={d.work.confidential} />
            </span>
          </div>
        )}
        <span className="project-open">
          <ArrowUpRight size={22} />
        </span>
      </Link>
      <div className="project-card-meta">
        <div>
          <Heading>
            <Link href={`/${locale}/work/${project.slug}`}>
              <MotionText text={title} />
            </Link>
          </Heading>
          <p className="project-kind">
            {project.nda
              ? d.work.confidential
              : project.petProject
                ? d.work.independentKind
                : d.work.commercialKind}
          </p>
        </div>
        <span className="project-tech">
          <MotionText text={project.technologies?.slice(0, 3).join(' / ')} />
        </span>
      </div>
    </article>
  )
}
