"use client";

import { useEffect, useRef, useState } from "react";

const LETTERS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
  "K", "L", "M", "N", "O", "P", "R", "S", "T", "W",
];

const CATEGORIES = [
  "Things at the beach", "Foods you eat with your hands", "Movie titles",
  "Things that are cold", "Animals", "Things in a kitchen", "Famous people",
  "Things you can wear", "Places in a city", "Things that make noise",
  "Things found in space", "Words with double letters", "Vacation destinations",
  "Things in a classroom", "Songs or musicians", "Things that are round",
  "Sports and games", "Things you plug in",
];

type Phase = "setup" | "ready" | "playing" | "round-over" | "game-over";
type Player = { name: string; score: number; eliminated: boolean };

function nextActivePlayer(players: Player[], current: number) {
  for (let offset = 1; offset <= players.length; offset += 1) {
    const index = (current + offset) % players.length;
    if (!players[index].eliminated) return index;
  }
  return current;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [playerNames, setPlayerNames] = useState(["Player 1", "Player 2"]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [targetScore, setTargetScore] = useState(3);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [timerRunning, setTimerRunning] = useState(false);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [roundWinner, setRoundWinner] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(false);
  const deadlineRef = useRef<number | null>(null);

  const availableCount = LETTERS.length - usedLetters.length;
  const activeCount = players.filter((player) => !player.eliminated).length;
  const timerColor = timeLeft <= 3 ? "danger" : timeLeft <= 6 ? "warning" : "safe";
  function playTone(frequency: number, duration = 0.1) {
    const AudioContextClass = window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  }

  function startGame() {
    const cleaned = playerNames.map((name, index) => name.trim() || `Player ${index + 1}`);
    setPlayerNames(cleaned);
    setPlayers(cleaned.map((name) => ({ name, score: 0, eliminated: false })));
    setPhase("ready");
    setCurrentPlayer(0);
    setCategory(CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]);
  }

  function startTimer() {
    if (phase === "ready") setPhase("playing");
    setTimeLeft(10);
    deadlineRef.current = Date.now() + 10_000;
    setTimerRunning(true);
    setAnswerLocked(false);
    playTone(520);
  }

  function advanceTurn() {
    if (!answerLocked) return;
    setCurrentPlayer(nextActivePlayer(players, currentPlayer));
    setTimeLeft(10);
    deadlineRef.current = Date.now() + 10_000;
    setTimerRunning(true);
    setAnswerLocked(false);
    playTone(620);
  }

  function pressLetter(letter: string) {
    if (phase !== "playing" || !timerRunning || answerLocked || usedLetters.includes(letter)) return;
    setUsedLetters((letters) => [...letters, letter]);
    setTimerRunning(false);
    setAnswerLocked(true);
    playTone(760);
  }

  function finishRound(winnerIndex: number) {
    setTimerRunning(false);
    setRoundWinner(winnerIndex);
    setPlayers((current) => {
      const updated = current.map((player, index) =>
        index === winnerIndex ? { ...player, score: player.score + 1 } : player,
      );
      setPhase(updated[winnerIndex].score >= targetScore ? "game-over" : "round-over");
      return updated;
    });
    playTone(880, 0.35);
  }

  function handleTimeout() {
    setTimerRunning(false);
    playTone(180, 0.45);
    const remaining = players
      .map((player, index) => ({ ...player, index }))
      .filter((player) => !player.eliminated && player.index !== currentPlayer);
    if (remaining.length === 1) {
      finishRound(remaining[0].index);
      return;
    }
    const updatedPlayers = players.map((player, index) =>
      index === currentPlayer ? { ...player, eliminated: true } : player,
    );
    setPlayers(updatedPlayers);
    setCurrentPlayer(nextActivePlayer(updatedPlayers, currentPlayer));
    setTimeLeft(10);
  }

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, (deadlineRef.current ?? Date.now()) - Date.now());
      setTimeLeft(Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        window.clearInterval(interval);
        handleTimeout();
      }
    }, 100);
    return () => window.clearInterval(interval);
  // The current turn snapshot is intentionally replaced whenever the turn changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning, currentPlayer]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === " " || event.key === "Enter") {
        if ((event.target as HTMLElement).tagName === "INPUT") return;
        event.preventDefault();
        if (phase === "ready" || (phase === "playing" && !timerRunning && !answerLocked)) startTimer();
        else if (phase === "playing" && answerLocked) advanceTurn();
        return;
      }
      const letter = event.key.toUpperCase();
      if (LETTERS.includes(letter)) pressLetter(letter);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function newRound() {
    const nextStarter = roundWinner === null ? 0 : (roundWinner + 1) % players.length;
    setPlayers((current) => current.map((player) => ({ ...player, eliminated: false })));
    setUsedLetters([]);
    setCurrentPlayer(nextStarter);
    setTimeLeft(10);
    setTimerRunning(false);
    setAnswerLocked(false);
    setRoundWinner(null);
    setCategory(CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]);
    setPhase("ready");
  }

  function resetGame() {
    setPhase("setup");
    setPlayers([]);
    setUsedLetters([]);
    setTimerRunning(false);
    setRoundWinner(null);
  }

  function addPlayer() {
    if (playerNames.length < 6) setPlayerNames((names) => [...names, `Player ${names.length + 1}`]);
  }

  function removePlayer(index: number) {
    if (playerNames.length > 2) setPlayerNames((names) => names.filter((_, i) => i !== index));
  }

  const centerLabel = phase === "ready" ? "Start round" : answerLocked ? "Pass turn" : timerRunning ? `${timeLeft} seconds` : "Tap to start";

  return (
    <main className="game-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Letter Rush home"><span className="brand-mark">LR</span><span>LETTER <strong>RUSH</strong></span></a>
        <button className="text-button" type="button" onClick={() => setShowRules(true)}>How to play <span aria-hidden="true">↗</span></button>
      </header>

      {phase === "setup" ? (
        <section className="setup" id="top">
          <div className="eyebrow"><span /> 10 seconds. One letter. Don’t freeze.</div>
          <h1>THINK FAST.<br /><em>PRESS FASTER.</em></h1>
          <p className="intro">The quick-fire category game for sharp minds and loud friends.</p>
          <div className="setup-card">
            <div className="setup-heading"><div><span>01</span><h2>WHO’S PLAYING?</h2></div><small>2–6 players</small></div>
            <div className="player-inputs">
              {playerNames.map((name, index) => (
                <label key={index}>
                  <span>{index + 1}</span>
                  <input aria-label={`Player ${index + 1} name`} maxLength={16} value={name} onChange={(event) => setPlayerNames((names) => names.map((item, i) => i === index ? event.target.value : item))} />
                  {playerNames.length > 2 && <button type="button" aria-label={`Remove ${name || `player ${index + 1}`}`} onClick={() => removePlayer(index)}>×</button>}
                </label>
              ))}
              {playerNames.length < 6 && <button className="add-player" type="button" onClick={addPlayer}>+ Add player</button>}
            </div>
            <div className="score-choice">
              <div><span>02</span><h2>CARDS TO WIN</h2></div>
              <div className="segmented" aria-label="Cards needed to win">
                {[3, 4, 5].map((score) => <button key={score} type="button" className={targetScore === score ? "selected" : ""} onClick={() => setTargetScore(score)}>{score}</button>)}
              </div>
            </div>
            <button className="primary-button" type="button" onClick={startGame}>LET’S PLAY <span>→</span></button>
          </div>
        </section>
      ) : (
        <section className="board" id="top">
          <div className="round-meta">
            <div><span className="round-label">CURRENT CATEGORY</span><h1>{category}</h1></div>
            <div className="round-actions">
              {phase === "ready" && <button type="button" onClick={() => setCategory(CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)])}>↻ New category</button>}
              <button type="button" onClick={resetGame}>New game</button>
            </div>
          </div>
          <div className="play-area">
            <aside className="scoreboard" aria-label="Scoreboard">
              <p>SCOREBOARD <span>First to {targetScore}</span></p>
              {players.map((player, index) => (
                <div className={`score-row ${index === currentPlayer && phase !== "round-over" && phase !== "game-over" ? "current" : ""} ${player.eliminated ? "eliminated" : ""}`} key={player.name + index}>
                  <span className="player-number">{index + 1}</span>
                  <div><strong>{player.name}</strong><small>{player.eliminated ? "Out this round" : index === currentPlayer ? "Your turn" : "Get ready"}</small></div>
                  <b>{player.score}</b>
                </div>
              ))}
              <div className="score-note">Collect {targetScore} cards to win the game.</div>
            </aside>
            <div className="wheel-column">
              <div className={`wheel ${timerColor}`} aria-label={`${availableCount} letters available`}>
                <div className="letter-grid">
                  {LETTERS.map((letter, index) => (
                    <button key={letter} type="button" className={usedLetters.includes(letter) ? "used" : ""} style={{ "--i": index } as React.CSSProperties} disabled={usedLetters.includes(letter) || phase !== "playing" || !timerRunning || answerLocked} onClick={() => pressLetter(letter)} aria-label={`${letter}${usedLetters.includes(letter) ? ", used" : ""}`}>{letter}</button>
                  ))}
                  <button className="timer-button" type="button" disabled={phase === "round-over" || phase === "game-over" || (timerRunning && !answerLocked)} onClick={phase === "ready" || (!timerRunning && !answerLocked) ? startTimer : advanceTurn} aria-label={centerLabel}>
                    <span className="timer-value">{timerRunning ? timeLeft : answerLocked ? "✓" : "10"}</span>
                    <span className="timer-label">{phase === "ready" ? "START" : answerLocked ? "PASS" : timerRunning ? "SECONDS" : "START"}</span>
                  </button>
                </div>
              </div>
              <div className="turn-prompt" aria-live="polite">
                {phase === "ready" && <><strong>{players[currentPlayer]?.name}, you’re up.</strong><span>Announce the category, then hit start.</span></>}
                {phase === "playing" && !timerRunning && !answerLocked && <><strong>{players[currentPlayer]?.name}, you’re still in.</strong><span>Tap the center to start your turn.</span></>}
                {phase === "playing" && timerRunning && <><strong>{players[currentPlayer]?.name}, name something!</strong><span>Press its first letter before time runs out.</span></>}
                {phase === "playing" && answerLocked && <><strong>Locked in!</strong><span>Tap the center to pass the turn.</span></>}
              </div>
            </div>
            <aside className="round-status">
              <p>ROUND STATUS</p><div className="status-number">{availableCount}<small>/ {LETTERS.length}</small></div><span>letters available</span><div className="status-rule" /><strong>{activeCount} player{activeCount === 1 ? "" : "s"} standing</strong><small>Run out of time and you’re out for the round.</small>
            </aside>
          </div>
        </section>
      )}

      {(phase === "round-over" || phase === "game-over") && roundWinner !== null && (
        <div className="modal-backdrop" role="presentation"><section className="result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title">
          <span className="result-kicker">{phase === "game-over" ? "GAME OVER" : "ROUND COMPLETE"}</span><div className="result-badge">{phase === "game-over" ? "★" : "+1"}</div><h2 id="result-title">{players[roundWinner].name} {phase === "game-over" ? "wins!" : "takes the card!"}</h2><p>{phase === "game-over" ? `First to ${targetScore}. Quick thinking pays off.` : `That’s ${players[roundWinner].score} of ${targetScore} cards needed to win.`}</p><button className="primary-button" type="button" onClick={phase === "game-over" ? resetGame : newRound}>{phase === "game-over" ? "PLAY AGAIN" : "NEXT ROUND"} <span>→</span></button>
        </section></div>
      )}

      {showRules && (
        <div className="modal-backdrop" role="presentation"><section className="rules-modal" role="dialog" aria-modal="true" aria-labelledby="rules-title">
          <button className="close-button" type="button" aria-label="Close rules" onClick={() => setShowRules(false)}>×</button><span className="result-kicker">THE RULES</span><h2 id="rules-title">Quick minds win cards.</h2>
          <ol><li><b>Pick a category.</b><span>Read it out loud and tap the center to start.</span></li><li><b>Name an answer.</b><span>You have 10 seconds. It must begin with an available letter.</span></li><li><b>Lock the letter.</b><span>Press its first letter, tap the center, and pass.</span></li><li><b>Stay in.</b><span>Run out of time and you’re out. Last player standing wins the card.</span></li></ol><p>First player to {targetScore} cards wins.</p>
        </section></div>
      )}
      <footer><span>LETTER RUSH</span><p>Made for game night. No account. No ads. Just play.</p><small>SPACE / ENTER = timer · A–W = letters</small></footer>
    </main>
  );
}
