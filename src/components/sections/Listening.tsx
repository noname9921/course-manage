import type { ListeningProps } from "../../types/listening"
import { useAudio } from "../../hooks/useAudio"
import { useState, useEffect, useRef } from "react"
import { getAudioUrl, type TtsProgress } from "../../helper/tts"
import { Pause, Play, ChevronUp, Volume2Icon } from "lucide-react"
import { ProgressBar } from "../ProgressBar"

function processTime(s: number): string {
  const minutes = Math.floor(s / 60).toString().padStart(2, "0")
  const seconds = Math.floor(s % 60).toString().padStart(2, "0")
  return `${minutes}:${seconds}`
}

type AudioGeneration =
  | { key: string, status: "loading", progress?: TtsProgress }
  | { key: string, status: "ready", url: string }
  | { key: string, status: "error", message: string }

function loadingMessage(progress?: TtsProgress): string {
  if (!progress) return "Loading the speech model from Hugging Face. The first download may take a while."
  if (progress.phase === "generation") {
    return `Generating audio (${progress.done}/${progress.total})...`
  }
  if (progress.status === "progress" && progress.percent !== undefined) {
    return `Downloading speech model (${Math.round(progress.percent)}%)${progress.file ? `: ${progress.file}` : ""}`
  }
  if (progress.status === "ready") return "Speech model ready; preparing audio..."
  if (progress.status === "done") return `Downloaded ${progress.file ?? "model file"}; loading model...`
  return `Preparing speech model${progress.file ? `: ${progress.file}` : ""}...`
}

export function Listening(props: ListeningProps) {
  const { listening } = props
  const [generation, setGeneration] = useState<AudioGeneration>()
  const [retryCount, setRetryCount] = useState(0)
  const requestKey = `${listening.id}|${listening.gender}|${listening.speed}|${listening.passage}|${retryCount}`
  const activeGeneration = generation?.key === requestKey ? generation : undefined
  const url = activeGeneration?.status === "ready" ? activeGeneration.url : undefined
  const loading = activeGeneration === undefined || activeGeneration.status === "loading"
  const error = activeGeneration?.status === "error" ? activeGeneration.message : undefined
  const progress = activeGeneration?.status === "loading" ? activeGeneration.progress : undefined
  const [volume, setVol] = useState<number>(1)
  const { playing, time, duration, play, pause, seek, setVolume, ref } = useAudio(url, false)
  const [showTranscript, setShowTranscript] = useState<boolean>(false)
  const fillRef = useRef<HTMLDivElement>(null)

  function updateBar() {
    const audio = ref.current
    const fill = fillRef.current
    if (audio && fill && audio.duration > 0) {
      const percent = Math.min(1, Math.max(0, audio.currentTime / audio.duration))
      fill.style.width = `${percent * 100}%`
    }
  }

  useEffect(() => {
    setVolume(volume)
  }, [volume])

  useEffect(() => {
    let cancelled = false
    getAudioUrl(listening, (progress) => {
      if (!cancelled) setGeneration({ key: requestKey, status: "loading", progress })
    })
      .then((audioUrl) => {
        if (!cancelled) setGeneration({ key: requestKey, status: "ready", url: audioUrl })
        else URL.revokeObjectURL(audioUrl)
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setGeneration({
            key: requestKey,
            status: "error",
            message: cause instanceof Error ? cause.message : String(cause),
          })
        }
      })
    return () => { cancelled = true }
  }, [listening, requestKey])

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  useEffect(() => {
    if (!playing) return

    let id = 0
    function tick() {
      updateBar()
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing])

  useEffect(() => { updateBar() }, [time])

  const onClickPlay = () => (playing ? pause() : play())

  return (
    <div className="h-fit p-4 my-6 rounded-sm bg-sky-100 border-2 border-sky-300 flex flex-col">
      <h2 className="text-xl font-bold mb-4">Listening</h2>
      <div className="p-2 pt-0">
        <div className="bg-white border border-sky-300 flex-1 flex flex-col p-4 items-center">
          <div className="w-full flex gap-4 items-center mb-2">
            <div className="w-10 text-base">{processTime(time)}</div>
            <ProgressBar fillRef={fillRef} onSeek={(f) => { if (duration > 0) seek(f * duration) }}></ProgressBar>
            <div className="w-8 text-base">{processTime(duration)}</div>
          </div>
          {loading && (
            <p role="status" className="my-2 text-sm text-sky-800">
              {loadingMessage(progress)}
            </p>
          )}
          {error && (
            <div role="alert" className="my-2 flex items-center gap-3 text-sm text-red-700">
              <span>Could not generate audio: {error}</span>
              <button
                type="button"
                className="underline"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Retry
              </button>
            </div>
          )}
          <div className="grid grid-cols-3 w-full">
            {
              !loading && !error && <button onClick={onClickPlay} disabled={!url} className="bg-white transition-all duration-200 rounded-full flex items-center justify-center justify-self-center col-start-2
              border-2 border-sky-300 aspect-square w-fit p-2.5">
                {playing ? <Pause size={20} strokeWidth={1} className="fill-sky-200 stroke-sky-500" /> : <Play size={20} strokeWidth={1} className="fill-sky-200 stroke-sky-500" />}
              </button>
            }
            <div className="col-start-3 place-self-center flex gap-4">
              <Volume2Icon width={35} />
              <input type="range" min={0} max={1} step={1e-4} defaultValue={1} onChange={(e) => setVol(e.target.valueAsNumber)} className="slider" />
              <div>{Math.round(volume * 100)}</div>
            </div>
          </div>
          {listening.allowTranscript && <div className="items-start w-full flex justify-start mt-4">
            <button className="duration-200 h-fit w-[20%] transition-all rounded-sm mb-2 bg-white p-2 flex justify-between border-[1.65px] border-sky-300"
              onClick={() => setShowTranscript(prev => !prev)}>
              Show transcript
              <ChevronUp className="transition-all duration-300" width={16} style={{ transform: showTranscript ? "rotate(180deg)" : "rotate(0deg)" }} />
            </button>
          </div>}
          <div className={"grid transition-[grid-template-rows] " + (showTranscript ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
            <div className="w-full overflow-hidden min-h-0">
              <div className="flex flex-col place-items-center">
                <h2 className="font-semibold text-lg">Transcript</h2>
              </div>
              {listening.passage}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}