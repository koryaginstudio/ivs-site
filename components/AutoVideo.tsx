"use client";

import { useRef, useState } from "react";

// Ролик стартует сам (без звука — иначе браузеры блокируют автозапуск), идёт по кругу.
// Обёртка с overflow:hidden даёт ровные скругления и в Safari (правка 09.12.2026).
export function AutoVideo({ src, poster, label, className, frameClassName, buttonClassName }: {
  src: string;
  poster?: string;
  label: string;
  className?: string;
  frameClassName?: string;
  buttonClassName?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  const toggleSound = () => {
    const video = ref.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted && video.paused) void video.play();
    setMuted(video.muted);
  };

  return (
    <div className={frameClassName}>
      <video
        ref={ref}
        className={className}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-label={label}
      />
      <button type="button" className={buttonClassName} onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? "Включить звук" : "Выключить звук"} title={muted ? "Включить звук" : "Выключить звук"}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" />
          {muted ? <path d="m17 9 5 6m0-6-5 6" /> : <path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" />}
        </svg>
      </button>
    </div>
  );
}
