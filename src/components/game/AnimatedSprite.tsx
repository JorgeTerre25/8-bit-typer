import { useEffect, useRef } from "react";

export type SpriteAnimation = "idle" | "attack" | "hurt";

interface SpriteAnimationFrames {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

interface SpriteDefinition {
  src: string;
  frameWidth: number;
  frameHeight: number;
  animations: Record<SpriteAnimation, SpriteAnimationFrames>;
}

const spriteScale = 3;

const sprites = {
  knight: {
    src: "/assets/sprites/sellsword-sheet.png",
    frameWidth: 68,
    frameHeight: 40,
  },
  wizard: {
    src: "/assets/sprites/apothecary-sheet.png",
    frameWidth: 68,
    frameHeight: 40,
  },
  archer: {
    src: "/assets/sprites/poacher-sheet.png",
    frameWidth: 68,
    frameHeight: 40,
  },
  goblin: {
    src: "/assets/sprites/goblin-sheet.png",
    frameWidth: 68,
    frameHeight: 40,
  },
  skeleton: {
    src: "/assets/sprites/skeleton-sheet.png",
    frameWidth: 68,
    frameHeight: 40,
  },
  wraith: {
    src: "/assets/sprites/wraith-sheet.png",
    frameWidth: 68,
    frameHeight: 40,
  },
  miniBoss: {
    src: "/assets/sprites/ogre-warlord-sheet.png",
    frameWidth: 84,
    frameHeight: 52,
  },
} satisfies Record<
  string,
  Pick<SpriteDefinition, "src" | "frameWidth" | "frameHeight">
>;

const animations: Record<SpriteAnimation, SpriteAnimationFrames> = {
  idle: { row: 0, frames: 2, fps: 3, loop: true },
  attack: { row: 1, frames: 6, fps: 12, loop: false },
  hurt: { row: 2, frames: 2, fps: 8, loop: false },
};

export type BattleSpriteId = keyof typeof sprites;

function getCanvasContext(canvas: HTMLCanvasElement | null) {
  if (!canvas) {
    return null;
  }

  const context = canvas.getContext("2d");
  return context ? { canvas, context } : null;
}

interface AnimatedSpriteProps {
  sprite: BattleSpriteId;
  animation: SpriteAnimation;
  animationId: number;
  label: string;
  className: string;
}

export function AnimatedSprite({
  sprite,
  animation,
  animationId,
  label,
  className,
}: AnimatedSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const definition = sprites[sprite];

  useEffect(() => {
    const drawingContext = getCanvasContext(canvasRef.current);
    if (!drawingContext) {
      console.error("Could not initialize the battle sprite canvas.");
      return;
    }
    const { canvas: targetCanvas, context: targetContext } = drawingContext;

    targetCanvas.width = definition.frameWidth * spriteScale;
    targetCanvas.height = definition.frameHeight * spriteScale;
    targetContext.imageSmoothingEnabled = false;

    const image = new Image();

    let activeAnimation: SpriteAnimation = animation;
    let frame = 0;
    let elapsed = 0;
    let previousTime: number | null = null;
    let requestId = 0;
    let cancelled = false;

    function renderFrame(time: number) {
      const currentAnimation = animations[activeAnimation];
      elapsed += previousTime === null ? 0 : time - previousTime;
      previousTime = time;
      const frameDuration = 1000 / currentAnimation.fps;

      while (elapsed >= frameDuration) {
        elapsed -= frameDuration;
        frame += 1;
        if (frame >= currentAnimation.frames) {
          if (currentAnimation.loop) {
            frame = 0;
          } else {
            activeAnimation = "idle";
            frame = 0;
            elapsed = 0;
            targetCanvas.dataset.animation = activeAnimation;
          }
        }
      }

      const activeFrames = animations[activeAnimation];
      targetContext.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      targetContext.drawImage(
        image,
        frame * definition.frameWidth,
        activeFrames.row * definition.frameHeight,
        definition.frameWidth,
        definition.frameHeight,
        0,
        0,
        targetCanvas.width,
        targetCanvas.height,
      );
      requestId = window.requestAnimationFrame(renderFrame);
    }

    targetCanvas.dataset.animation = activeAnimation;
    image.onload = () => {
      if (!cancelled) {
        requestId = window.requestAnimationFrame(renderFrame);
      }
    };
    image.onerror = () => {
      console.error(`Could not load battle sprite: ${definition.src}`);
      if (!cancelled) {
        targetCanvas.dataset.imageError = "true";
      }
    };
    image.src = definition.src;

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(requestId);
    };
  }, [
    animation,
    animationId,
    definition.frameHeight,
    definition.frameWidth,
    definition.src,
  ]);

  return (
    <canvas
      aria-label={label}
      className={className}
      data-animation={animation}
      key={animationId}
      ref={canvasRef}
      role="img"
    />
  );
}
