import type { Champion } from "../../types";
import {
  AnimatedSprite,
  type SpriteAnimation,
} from "./AnimatedSprite";

interface HeroSpriteProps {
  champion: Champion;
  animation: SpriteAnimation;
  animationId: number;
}

export function HeroSprite({
  champion,
  animation,
  animationId,
}: HeroSpriteProps) {
  return (
    <AnimatedSprite
      animation={animation}
      animationId={animationId}
      className="battle-sprite hero-battle-sprite"
      label={champion.name}
      sprite={champion.id}
    />
  );
}
