import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check } from 'lucide-react'
import { useUI } from '../store/ui'
import s from './Toast.module.css'

export function Toast() {
  const toast = useUI((st) => st.toast)
  const hide = useUI((st) => st.hideToast)
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(hide, 5200)
    return () => window.clearTimeout(t)
  }, [toast, hide])

  return (
    <div className={s.region} aria-live="polite" role="status">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={s.toast}
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, transition: { duration: 0.16 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            <Check aria-hidden="true" className={s.icon} />
            <span>{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.run()
                  hide()
                }}
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
