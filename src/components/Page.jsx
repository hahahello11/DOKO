import { motion } from 'framer-motion'

const ease = [0.76, 0, 0.24, 1]

/** Wraps a route. On exit a deep-ocean curtain rises with the name on it; on enter it lifts away. */
export default function Page({ children, label }) {
  return (
    <motion.div
      initial="initial"
      animate="enter"
      exit="exit"
      variants={{
        initial: { opacity: 1 },
        enter: { opacity: 1 },
        exit: { opacity: 0.999, transition: { duration: 0.8 } },
      }}
    >
      {children}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-deep"
        variants={{
          initial: { scaleY: 1, originY: 0 },
          enter: { scaleY: 0, originY: 0, transition: { duration: 0.9, ease, delay: 0.2, originY: { duration: 0 } } },
          exit: { scaleY: 1, originY: 1, transition: { duration: 0.7, ease, originY: { duration: 0 } } },
        }}
      >
        <motion.span
          className="display px-6 text-center text-5xl tracking-[0.04em] text-sand md:text-8xl"
          variants={{
            initial: { opacity: 1, y: 0 },
            enter: { opacity: 0, y: -30, transition: { duration: 0.4 } },
            exit: { opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.3 } },
          }}
        >
          {label}
        </motion.span>
      </motion.div>
    </motion.div>
  )
}
