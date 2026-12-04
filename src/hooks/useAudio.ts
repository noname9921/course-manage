import { useState, useRef, useEffect } from "react";

let current: HTMLAudioElement | null = null

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  });
}

export function useAudio(url?: string, autoplay = true) {
  const ref = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    if (!url) return
    const audio = new Audio(url)
    ref.current = audio

    const onMeta = () => setDuration(isFinite(audio.duration) ? audio.duration : 0)
    const onTime = () => setTime(audio.currentTime)
    const onPause = () => setPlaying(false)
    const onPlay = () => {
      if (current && current !== audio) current.pause()
      current = audio
      setPlaying(true)
    }
    const onEnded = () => {
      setPlaying(false)
      setTime(audio.duration)
      sleep(1000).then(() => audio.currentTime = 0)
    }

    audio.addEventListener("loadedmetadata", onMeta)
    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("pause", onPause)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("ended", onEnded)

    if (autoplay) audio.play().catch(() => { })

    return () => {
      if (current === audio) current = null
      audio.pause()
      audio.removeEventListener("loadedmetadata", onMeta)
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("pause", onPause)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("ended", onEnded)
      ref.current = null
      setPlaying(false)
      setTime(0)
      setDuration(0)
    }
  }, [url, autoplay])

  const play = () => ref.current?.play().catch(console.error)
  const pause = () => ref.current?.pause()
  const restart = () => {
    if (!ref.current) return
    ref.current.currentTime = 0
    ref.current.play().catch(console.error)
  }
  const seek = (t: number) => { if (ref.current) ref.current.currentTime = t }
  const setVolume = (v: number) => { if (ref.current) ref.current.volume = v }
  return { playing, time, duration, play, pause, restart, seek, setVolume, ref }
}