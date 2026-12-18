import { useEffect, useState } from 'react';
import { VIDEO_ASSETS } from '../data/chapter1_1Parser';
import type { VideoClipId } from '../types/game';

interface SceneVideoStageProps {
  videoId: VideoClipId;
  nextVideoId: VideoClipId | null;
  isSceneTransition: boolean;
  transitionTitle: string;
  transitionSubtitle: string | null;
}

export function SceneVideoStage({
  videoId,
  nextVideoId,
  isSceneTransition,
  transitionTitle,
  transitionSubtitle,
}: SceneVideoStageProps) {
  const [activeVideo, setActiveVideo] = useState<VideoClipId>(videoId);
  const [outgoingVideo, setOutgoingVideo] = useState<VideoClipId | null>(null);

  useEffect(() => {
    if (videoId === activeVideo) return;
    setOutgoingVideo(activeVideo);
    setActiveVideo(videoId);

    const timer = window.setTimeout(() => {
      setOutgoingVideo(null);
    }, 340);

    return () => window.clearTimeout(timer);
  }, [videoId, activeVideo]);

  useEffect(() => {
    if (!nextVideoId || nextVideoId === activeVideo) return;
    const controller = new AbortController();
    void fetch(VIDEO_ASSETS[nextVideoId], { signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [nextVideoId, activeVideo]);

  return (
    <div className="relative w-full aspect-video overflow-hidden rounded-sm border border-[#c6d7ea]/16 bg-[#05070c] shadow-[0_20px_56px_rgba(0,0,0,0.72)]">
      {/* Outgoing clip layer for seamless intra-scene crossfades */}
      {outgoingVideo && outgoingVideo !== activeVideo && (
        <video
          key={`out-${outgoingVideo}`}
          src={VIDEO_ASSETS[outgoingVideo]}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Active 16:9 scene clip (muted; music and environmental SFX are managed separately) */}
      <video
        key={`active-${activeVideo}`}
        data-testid="scene-video-active"
        data-video-id={activeVideo}
        src={VIDEO_ASSETS[activeVideo]}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out"
      />

      {/* Subtle framing vignette inside the video edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 42px rgba(4, 6, 10, 0.45)',
        }}
      />

      {/* Scene Transition Interstitial Overlay */}
      {isSceneTransition && (
        <div
          data-testid="scene-transition-card"
          className="amoy-fade-in absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#05070c]/86 px-6 text-center"
        >
          {transitionSubtitle && (
            <p className="text-[11px] sm:text-xs tracking-[0.24em] uppercase text-[#93cde2]">
              {transitionSubtitle}
            </p>
          )}
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-medium tracking-[0.14em] uppercase text-[#edf3fa] text-balance">
            {transitionTitle}
          </h2>
          <div className="mt-4 h-px w-14 bg-[#c6d7ea]/25" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
