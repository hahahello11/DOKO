import { useEffect, useState } from 'react'

/** True once the element is within `margin` of the screen, and stays true. Used to hold photos back until needed. */
export function useNear(ref, margin = '600px') {
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (near || !ref.current) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: `${margin} 0px` })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [near, ref, margin])
  return near
}
