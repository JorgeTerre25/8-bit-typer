import type { Champion } from "../../types";

const championSprites: Record<Champion["id"], string> = {
  knight: "/assets/sprites/hero-knight.svg",
  wizard: "/assets/sprites/hero-wizard.svg",
  archer: "/assets/sprites/hero-archer.svg",
};

export function HeroSprite({ champion }: { champion: Champion }) {
  return (
    <div
      aria-label={champion.name}
      className={`combat-portrait hero-portrait portrait-${champion.id}`}
      role="img"
    >
      <img
        alt=""
        className="hero-sprite-image"
        draggable={false}
        src={championSprites[champion.id]}
      />
    </div>
  );
}
