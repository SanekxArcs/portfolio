'use client'

import {useState} from 'react'
import {AnimatePresence, motion} from 'motion/react'
import {ChevronDown} from 'lucide-react'
import type {Dictionary} from '@/lib/i18n/dictionaries'

type Client = {
  name: string
  url: string
  featured: boolean
  linked: boolean
  logo?: string
  logoIsMark?: boolean
}
import {
  MotionNumber,
  MotionText,
  smoothEase,
  useStudioReducedMotion,
} from './motion-text'

export function StudioClients({d, clients}: {d: Dictionary; clients: Client[]}) {
  const [expanded, setExpanded] = useState(false)
  const reduced = useStudioReducedMotion()
  const featured = clients.filter((client) => client.featured)
  const remaining = clients.filter((client) => !client.featured)
  // Logos are drawn as a mask in the text colour, so every brand sits in the same
  // palette and follows the theme. A wordmark replaces the name; a symbol sits beside it.
  const clientLabel = (client: Client) =>
    client.logo ? (
      <>
        <span
          className={`studio-client-logo${client.logoIsMark ? ' is-mark' : ''}`}
          style={{'--logo': `url("${encodeURI(client.logo)}")`} as React.CSSProperties}
          aria-hidden="true"
        />
        <span className={client.logoIsMark ? undefined : 'sr-only'}>{client.name}</span>
      </>
    ) : (
      <span>{client.name}</span>
    )
  const renderClient = (client: Client) => {
    const className = `studio-client-name${client.logo ? ' has-logo' : ''}${client.logoIsMark ? ' has-mark' : ''}`
    return (
      <li key={client.url}>
        {client.linked ? (
          <a
            className={className}
            href={client.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${client.name} — ${d.clients.visit}`}
          >
            {clientLabel(client)}
          </a>
        ) : (
          <div className={className}>{clientLabel(client)}</div>
        )}
      </li>
    )
  }

  return (
    <section
      className="studio-clients studio-wrap"
      aria-labelledby="studio-clients-title"
    >
      <div className="studio-clients-heading" data-reveal>
        <div>
          <h2 id="studio-clients-title">
            <MotionText text={d.clients.title} />
          </h2>
        </div>
        <p className="studio-clients-intro">
          <MotionText text={d.clients.intro} />
        </p>
      </div>
      <ul className="studio-client-grid">{featured.map(renderClient)}</ul>
      <div id="studio-more-clients">
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="more-clients"
              initial={{height: 0, opacity: 0}}
              animate={{height: 'auto', opacity: 1}}
              exit={{height: 0, opacity: 0}}
              transition={{duration: reduced ? 0 : 0.4, ease: smoothEase}}
              className="studio-clients-more"
            >
              <ul className="studio-client-grid">
                {remaining.map(renderClient)}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <button
        type="button"
        className="studio-clients-toggle"
        aria-expanded={expanded}
        aria-controls="studio-more-clients"
        onClick={() => setExpanded(!expanded)}
      >
        <MotionText text={expanded ? d.clients.showLess : d.clients.showAll} />
        <span className="studio-clients-count">
          <MotionNumber value={clients.length} />
        </span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <p className="studio-clients-note">
        <MotionText text={d.clients.note} />
      </p>
    </section>
  )
}
