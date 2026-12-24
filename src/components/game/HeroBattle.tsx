import { ArrowLeft, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTypingEngine } from "../../hooks/useTypingEngine";
import { WordDisplay } from "../typing/WordDisplay";
import type { BattleEnemy, ChampionId } from "../../types";
import { CHAMPIONS } from "../../utils/champions";
import {
  createEnemy,
  getChampionWordBank,
  getWordTimerDuration,
} from "../../utils/heroBattle";
import { BattleArena } from "./BattleArena";
import type { SpriteAnimation } from "./AnimatedSprite";

interface HeroBattleProps {
  championId: ChampionId;
  onMainMenu: () => void;
  wordBank: string[];
  bossWordBank: string[];
}

type BattleStatus = "playing" | "defeat";

interface BattleSpriteEvent {
  id: number;
  hero: SpriteAnimation;
  enemy: SpriteAnimation;
}

function getPhraseLength(): number {
  return Math.floor(Math.random() * 3) + 3;
}

export function HeroBattle({
  championId,
  onMainMenu,
  wordBank,
  bossWordBank,
}: HeroBattleProps) {
  const champion = CHAMPIONS[championId];
  const [enemy, setEnemy] = useState<BattleEnemy>(() => createEnemy(1));
  const battleWordBank = useMemo(
    () =>
      enemy.kind === "miniBoss"
        ? bossWordBank
        : getChampionWordBank(wordBank, championId),
    [bossWordBank, championId, enemy.kind, wordBank],
  );
  const engine = useTypingEngine(battleWordBank, false);
  const inputRef = useRef<HTMLInputElement>(null);
  const deadlineRef = useRef(0);
  const resolvingRef = useRef(false);
  const phraseResultsRef = useRef(new Map<string, boolean>());
  const [playerHealth, setPlayerHealth] = useState(champion.maxHealth);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [battleStatus, setBattleStatus] = useState<BattleStatus>("playing");
  const [wordTimeLeft, setWordTimeLeft] = useState(0);
  const [roundKey, setRoundKey] = useState(0);
  const [phraseStartIndex, setPhraseStartIndex] = useState(0);
  const [phraseLength, setPhraseLength] = useState(getPhraseLength);
  const [lastResult, setLastResult] = useState("");
  const [spriteEvent, setSpriteEvent] = useState<BattleSpriteEvent>({
    id: 0,
    hero: "idle",
    enemy: "idle",
  });

  const currentWord = engine.words[engine.activeWordIndex];
  const phraseWords = engine.words.slice(
    phraseStartIndex,
    phraseStartIndex + phraseLength,
  );
  const phrase = phraseWords
    .map((wordData) =>
      wordData.characters
        .filter((character) => character.status !== "extra")
        .map((character) => character.char)
        .join(""),
    )
    .join(" ");
  const wordDuration = getWordTimerDuration(enemy.kind === "miniBoss");
  const hasPhraseStart = Boolean(engine.words[phraseStartIndex]);

  const resolvePhrase = useCallback((succeeded: boolean) => {
    if (battleStatus !== "playing" || resolvingRef.current) {
      return;
    }

    resolvingRef.current = true;
    if (succeeded) {
      const hitCount =
        champion.doubleHitChance > 0 &&
        Math.random() < champion.doubleHitChance
          ? 2
          : 1;
      const damage = champion.attackDamage * hitCount;
      const remainingEnemyHealth = Math.max(0, enemy.health - damage);

      setSpriteEvent((event) => ({
        id: event.id + 1,
        hero: "attack",
        enemy: remainingEnemyHealth === 0 ? "idle" : "hurt",
      }));

      if (remainingEnemyHealth === 0) {
        setDefeatedCount((count) => count + 1);
        setEnemy(createEnemy(enemy.encounter + 1));
        setLastResult(
          `${enemy.name} defeated${hitCount === 2 ? " with a double hit" : ""}!`,
        );
      } else {
        setEnemy({ ...enemy, health: remainingEnemyHealth });
        setLastResult(
          `${hitCount === 2 ? "Double hit! " : ""}${damage} damage dealt.`,
        );
      }
      return;
    }

    setSpriteEvent((event) => ({
      id: event.id + 1,
      hero: "hurt",
      enemy: "attack",
    }));
    const remainingPlayerHealth = Math.max(0, playerHealth - enemy.damage);
    setPlayerHealth(remainingPlayerHealth);
    setLastResult(
      `${enemy.name} struck for ${enemy.damage} damage. The same enemy remains.`,
    );
    if (remainingPlayerHealth === 0) {
      setBattleStatus("defeat");
      engine.finish();
    }
  }, [battleStatus, champion, enemy, engine, playerHealth]);

  const startNextPhrase = useCallback((startIndex: number) => {
    phraseResultsRef.current.clear();
    setPhraseStartIndex(startIndex);
    setPhraseLength(getPhraseLength());
    setRoundKey((key) => key + 1);
  }, []);

  const submitPhraseWord = useCallback(
    (expired = false) => {
      if (battleStatus !== "playing" || resolvingRef.current || !currentWord) {
        return;
      }

      const currentWordIndex = engine.activeWordIndex;
      const wordSucceeded = engine.submitWord(true);
      if (wordSucceeded === null) {
        return;
      }

      phraseResultsRef.current.set(currentWord.id, wordSucceeded);
      if (expired) {
        resolvePhrase(false);
        startNextPhrase(currentWordIndex + 1);
        return;
      }

      const phraseEndIndex = phraseStartIndex + phraseLength;
      if (currentWordIndex + 1 < phraseEndIndex) {
        return;
      }

      const phraseSucceeded = engine.words
        .slice(phraseStartIndex, phraseEndIndex)
        .every(
          (wordData) =>
            (wordData.id === currentWord.id
              ? wordSucceeded
              : phraseResultsRef.current.get(wordData.id)) === true,
        );
      resolvePhrase(phraseSucceeded);
      startNextPhrase(phraseEndIndex);
    },
    [
      battleStatus,
      currentWord,
      engine,
      phraseLength,
      phraseStartIndex,
      resolvePhrase,
      startNextPhrase,
    ],
  );

  const submitPhraseWordRef = useRef(submitPhraseWord);
  useEffect(() => {
    submitPhraseWordRef.current = submitPhraseWord;
  }, [submitPhraseWord]);

  useEffect(() => {
    if (enemy.encounter === 1) {
      return;
    }

    engine.reset();
    phraseResultsRef.current.clear();
    resolvingRef.current = false;
    setPhraseStartIndex(0);
    setPhraseLength(getPhraseLength());
    setRoundKey((key) => key + 1);
    setLastResult(
      enemy.kind === "miniBoss"
        ? "Mini-boss! Very difficult phrases; 3 seconds per phrase."
        : "",
    );
  }, [enemy.encounter, enemy.kind, engine.reset]);

  useEffect(() => {
    if (battleStatus !== "playing" || !hasPhraseStart) {
      return;
    }

    deadlineRef.current = performance.now() + wordDuration;
    setWordTimeLeft(wordDuration);
    resolvingRef.current = false;

    const timerId = window.setInterval(() => {
      const remaining = Math.max(0, deadlineRef.current - performance.now());
      setWordTimeLeft(remaining);
      if (remaining === 0) {
        window.clearInterval(timerId);
        submitPhraseWordRef.current(true);
      }
    }, 50);

    return () => window.clearInterval(timerId);
  }, [battleStatus, hasPhraseStart, roundKey, wordDuration]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, [battleStatus, roundKey]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const key = event.key;
    if (
      key === " " ||
      key === "Enter" ||
      key === "Backspace" ||
      /^[a-z]$/i.test(key)
    ) {
      event.preventDefault();
      if (key === " ") {
        if (engine.activeWordIndex < phraseStartIndex + phraseLength - 1) {
          submitPhraseWord();
        }
      } else if (key === "Enter") {
        if (engine.activeWordIndex === phraseStartIndex + phraseLength - 1) {
          submitPhraseWord();
        } else {
          setLastResult("Use Space between words; press Enter after the final word.");
        }
      } else if (
        key === "Backspace" &&
        engine.activeWordIndex === phraseStartIndex &&
        engine.activeCharIndex === 0
      ) {
        return;
      } else {
        engine.handleKey(key);
      }
    }
  }

  function restartBattle() {
    engine.reset();
    phraseResultsRef.current.clear();
    setPlayerHealth(champion.maxHealth);
    setEnemy(createEnemy(1));
    setDefeatedCount(0);
    setBattleStatus("playing");
    setPhraseStartIndex(0);
    setPhraseLength(getPhraseLength());
    setLastResult("");
    setSpriteEvent((event) => ({
      id: event.id + 1,
      hero: "idle",
      enemy: "idle",
    }));
    resolvingRef.current = false;
    setRoundKey((key) => key + 1);
  }

  const progress = wordDuration > 0 ? (wordTimeLeft / wordDuration) * 100 : 0;

  return (
    <main className="app-shell">
      <div className="typing-app hero-battle-app">
        <header className="app-header battle-header">
          <div>
            <p className="eyebrow">Hero mode · encounter {enemy.encounter}</p>
            <h1>{champion.name}&apos;s Quest</h1>
          </div>
          <div className="battle-actions">
            <button
              className="menu-nav-button"
              onClick={onMainMenu}
              type="button"
            >
              <ArrowLeft aria-hidden="true" size={15} />
              Modes
            </button>
            <button
              className="reset-button"
              onClick={restartBattle}
              type="button"
            >
              <RotateCcw aria-hidden="true" size={15} />
              Restart
            </button>
          </div>
        </header>

        <BattleArena
          champion={champion}
          defeatedCount={defeatedCount}
          enemy={enemy}
          enemyPhrase={phrase}
          health={playerHealth}
          animationId={spriteEvent.id}
          heroAnimation={spriteEvent.hero}
          enemyAnimation={spriteEvent.enemy}
        />

        {battleStatus === "playing" ? (
          <section
            aria-label="Type the enemy's phrase"
            className="typing-panel battle-typing-panel"
            onClick={() => inputRef.current?.focus({ preventScroll: true })}
          >
            <div className="battle-word-timer">
              <div
                aria-label={`${(wordTimeLeft / 1000).toFixed(1)} seconds left for this phrase`}
                className="timer-track"
                role="presentation"
              >
                <div
                  className="timer-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="timer-value">
                {(wordTimeLeft / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="typing-arena">
              {phraseWords.length > 0 && (
                <WordDisplay
                  activeCharIndex={engine.activeCharIndex}
                  activeWordIndex={engine.activeWordIndex - phraseStartIndex}
                  inputRef={inputRef}
                  status={engine.status}
                  words={phraseWords}
                />
              )}
              <input
                aria-label="Type the enemy's assigned phrase"
                autoComplete="off"
                autoCorrect="off"
                className="typing-input"
                onKeyDown={handleKeyDown}
                ref={inputRef}
                spellCheck={false}
                tabIndex={0}
                type="text"
              />
            </div>
            <p aria-live="polite" className="status-message">
              {lastResult ||
                "Separate words with Space, then press Enter after the final word to attack."}
            </p>
          </section>
        ) : (
          <section className="battle-result result-defeat" role="status">
            <strong>Defeated</strong>
            <span>
              You defeated {defeatedCount}{" "}
              {defeatedCount === 1 ? "enemy" : "enemies"} before falling.
            </span>
          </section>
        )}

        <footer className="app-footer">
          <span>
            <kbd>Space</kbd> separates words
          </span>
          <span>
            <kbd>Enter</kbd> submits the phrase
          </span>
          <span>
            Every 10th enemy is a mini-boss
          </span>
          <span>
            <kbd>Backspace</kbd> corrects a letter
          </span>
        </footer>
      </div>
    </main>
  );
}
