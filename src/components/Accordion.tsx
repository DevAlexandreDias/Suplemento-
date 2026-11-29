import { useId, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus } from 'lucide-react'
import s from './Accordion.module.css'

export function AccordionItem({ title, children, defaultOpen = false, level = 3 }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean; level?: 2 | 3 | 4 }) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  const H = `h${level}` as 'h3'
  return (
    <div className={s.item} data-open={open || undefined}>
      <H className={s.heading}>
        <button type="button" aria-expanded={open} aria-controls={`${id}-p`} id={`${id}-b`} onClick={() => setOpen((o) => !o)}>
          <span>{title}</span>
          <Plus aria-hidden="true" className={s.icon} />
        </button>
      </H>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-p`}
            role="region"
            aria-labelledby={`${id}-b`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className={s.panel}
          >
            <div className={s.body}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
