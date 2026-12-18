import { BACKGROUND_ASSETS, CG_ASSETS, SPRITE_ASSETS } from '../data/chapter1Assets';
import type { BackgroundId, CgId, SpriteId } from '../types/game';

interface SceneStageProps {
  bg: BackgroundId;
  sprite: SpriteId;
  cg: CgId | null;
  inMemory: boolean;
  isSceneTransition: boolean;
  transitionPartTitle: string;
  transitionTitle: string;
  transitionSubtitle: string;
}

export function SceneStage({
  bg,
  sprite,
  cg,
  inMemory,
  isSceneTransition,
  transitionPartTitle,
  transitionTitle,
  transitionSubtitle,
}: SceneStageProps) {
  const bgSrc = BACKGROUND_ASSETS[bg];
  const spriteSrc = sprite !== 'None' ? SPRITE_ASSETS[sprite] : null;
  const cgSrc = cg ? CG_ASSETS[cg] : null;

  return (
    <div
      data-testid="vn-scene-stage"
      data-bg={bg}
      data-sprite={sprite}
      data-cg={cg ?? 'none'}
      className="relative w-full aspect-video overflow-hidden rounded-sm border border-[#c6d7ea]/16 bg-[#05070c] shadow-[0_20px_56px_rgba(0,0,0,0.72)] select-none"
    >
      {/* Static Scene Background */}
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={[
          'absolute inset-0 h-full w-full object-cover',
          inMemory ? 'sepia-[0.14]' : '',
        ].join(' ')}
      />

      {/* Character Sprite Layer (hidden while a full-screen CG is active) */}
      {spriteSrc && !cgSrc && !isSceneTransition && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center px-6">
          <img
            data-testid="vn-sprite-active"
            data-sprite-id={sprite}
            src={spriteSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-[94%] w-auto max-w-full object-contain object-bottom drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
          />
        </div>
      )}

      {/* Static CG Presentation */}
      {cgSrc && !isSceneTransition && (
        <img
          data-testid="vn-cg-active"
          data-cg-id={cg}
          src={cgSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={[
            'absolute inset-0 z-20 h-full w-full object-cover',
            inMemory ? 'sepia-[0.10]' : '',
          ].join(' ')}
        />
      )}

      {/* Memory 1 warm palette treatment specified in script implementation note */}
      {inMemory && !isSceneTransition && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-25 bg-amber-900/12"
        />
      )}

      {/* Subtle framing vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
        style={{
          boxShadow: 'inset 0 0 42px rgba(4, 6, 10, 0.45)',
        }}
      />

      {/* Scene Transition Interstitial */}
      {isSceneTransition && (
        <div
          data-testid="scene-transition-card"
          className="amoy-fade-in absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#05070c]/88 px-6 text-center"
        >
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#a3b5ca]">
            {transitionPartTitle}
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-medium tracking-[0.14em] uppercase text-[#edf3fa] text-balance">
            {transitionTitle}
          </h2>
          {transitionSubtitle && (
            <p className="mt-2 text-xs tracking-[0.16em] uppercase text-[#93cde2] max-w-[54ch]">
              {transitionSubtitle}
            </p>
          )}
          <div className="mt-4 h-px w-14 bg-[#c6d7ea]/25" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
