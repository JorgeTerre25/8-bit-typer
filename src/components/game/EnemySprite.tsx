import type { BattleEnemy } from "../../types";
import { HealthBar } from "./HealthBar";

const enemySprites: Record<BattleEnemy["kind"], string> = {
  goblin: "/assets/sprites/enemy-goblin.svg",
  skeleton: "/assets/sprites/enemy-skeleton.svg",
  wraith: "/assets/sprites/enemy-wraith.svg",
  miniBoss: "/assets/sprites/enemy-miniboss.svg",
};

interface EnemySpriteProps {
  enemy: BattleEnemy;
  word: string;
}

export function EnemySprite({ enemy, word }: EnemySpriteProps) {
  return (
    <div className={`enemy-card enemy-${enemy.kind}`}>
      <div className="enemy-card-heading">
        <span>
          {enemy.kind === "miniBoss" ? "Mini-boss" : "Enemy"}{" "}
          {String(enemy.encounter).padStart(2, "0")}
        </span>
        <span className="enemy-intent">ATK {enemy.damage}</span>
      </div>
      <div
        className={`combat-portrait enemy-portrait portrait-${enemy.kind}`}
        role="img"
        aria-label={enemy.name}
      >
        <img
          alt=""
          className="enemy-sprite-image"
          draggable={false}
          src={enemySprites[enemy.kind]}
        />
      </div>
      <h2>{enemy.name}</h2>
      <HealthBar
        current={enemy.health}
        label="Enemy HP"
        maximum={enemy.maxHealth}
        tone={enemy.kind}
      />
      <p className="enemy-instruction">Type the assigned word:</p>
      <p className="enemy-word" aria-label={`Word: ${word}`}>
        {word}
      </p>
    </div>
  );
}
