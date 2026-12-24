import type { BattleEnemy } from "../../types";
import {
  AnimatedSprite,
  type SpriteAnimation,
} from "./AnimatedSprite";
import { HealthBar } from "./HealthBar";

interface EnemySpriteProps {
  enemy: BattleEnemy;
  phrase: string;
  animation: SpriteAnimation;
  animationId: number;
}

export function EnemySprite({
  enemy,
  phrase,
  animation,
  animationId,
}: EnemySpriteProps) {
  return (
    <div className={`enemy-card enemy-${enemy.kind}`}>
      <div className="enemy-card-heading">
        <span>
          {enemy.kind === "miniBoss" ? "Mini-boss" : "Enemy"}{" "}
          {String(enemy.encounter).padStart(2, "0")}
        </span>
        <span className="enemy-intent">ATK {enemy.damage}</span>
      </div>
      <AnimatedSprite
        animation={animation}
        animationId={animationId}
        className="battle-sprite enemy-battle-sprite"
        label={enemy.name}
        sprite={enemy.kind}
      />
      <h2>{enemy.name}</h2>
      <HealthBar
        current={enemy.health}
        label="Enemy HP"
        maximum={enemy.maxHealth}
        tone={enemy.kind}
      />
      <p className="enemy-instruction">
        Type the phrase; separate words with Space.
      </p>
      <p className="enemy-word" aria-label={`Phrase: ${phrase}`}>
        {phrase}
      </p>
    </div>
  );
}
