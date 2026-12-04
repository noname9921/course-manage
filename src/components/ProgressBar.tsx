import type { RefObject, MouseEvent } from "react";

export function ProgressBar({ fillRef, onSeek }: { fillRef?: RefObject<HTMLDivElement | null>, onSeek?: (fraction: number) => void }) {
  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const fraction = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    onSeek?.(fraction)
  }
  return <div onClick={handleClick} className="flex-1 bg-white border-2 border-sky-300 h-2.75 mx-3 rounded-full">
    <div ref={fillRef} className="bg-sky-200 h-full rounded-full" />
  </div>
}