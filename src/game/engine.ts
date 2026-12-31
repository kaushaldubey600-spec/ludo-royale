import { isTrackIndexSafe, progressToTrackIndex } from './boardGeometry.ts';
import { COLOR_META } from './types.ts';
import type {
  AIDifficulty,
  GameMode,
  GameState,
  PlayerColor,
  PlayerState,
} from './types.ts';

export const FINISH_PROGRESS = 56;
export const MAX_OUTER_PROGRESS = 50;

export interface PlayerSetupConfig {
  id: string;
  name: string;
  color: PlayerColor;
  isBot: boolean;
  difficulty?: AIDifficulty;
  connected?: boolean;
}

export function getColorsForPlayerCount(count: number): PlayerColor[] {
  if (count === 2) return ['red', 'yellow'];
  if (count === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}

export function createInitialGameState(
  id: string,
  mode: GameMode,
  configs: PlayerSetupConfig[]
): GameState {
  const players: PlayerState[] = configs.map((cfg) => ({
    id: cfg.id,
    name: cfg.name.trim() || `${COLOR_META[cfg.color].label} Player`,
    color: cfg.color,
    isBot: cfg.isBot,
    difficulty: cfg.difficulty,
    connected: cfg.connected ?? true,
    tokens: [0, 1, 2, 3].map((tokenId) => ({
      id: tokenId,
      color: cfg.color,
      progress: -1,
    })),
    captures: 0,
    sixesRolled: 0,
    turnsTaken: 0,
    finishRank: null,
  }));

  const first = players[0];
  return {
    id,
    mode,
    playerCount: players.length,
    players,
    currentTurnIndex: 0,
    phase: 'roll',
    diceValue: null,
    lastRollId: 0,
    consecutiveSixes: 0,
    validTokenIds: [],
    winnerColor: null,
    finishOrder: [],
    startedAt: Date.now(),
    finishedAt: null,
    statusMessage: `${first.name}'s turn — Roll the dice`,
    lastMove: null,
    turnCount: 1,
  };
}

export function getValidTokenIds(player: PlayerState, diceValue: number): number[] {
  const valid: number[] = [];
  for (const token of player.tokens) {
    if (token.progress === FINISH_PROGRESS) continue;
    if (token.progress === -1) {
      if (diceValue === 6) valid.push(token.id);
    } else if (token.progress + diceValue <= FINISH_PROGRESS) {
      valid.push(token.id);
    }
  }
  return valid;
}

export function findNextActivePlayerIndex(players: PlayerState[], currentIdx: number): number {
  const count = players.length;
  for (let step = 1; step <= count; step++) {
    const candidateIdx = (currentIdx + step) % count;
    if (players[candidateIdx].finishRank === null) {
      return candidateIdx;
    }
  }
  return currentIdx;
}

export interface RollResult {
  nextState: GameState;
  forfeitedTripleSix: boolean;
  noValidMoves: boolean;
}

export function applyDiceRoll(state: GameState, diceValue: number): RollResult {
  if (state.phase !== 'roll' || state.finishedAt !== null) {
    return { nextState: state, forfeitedTripleSix: false, noValidMoves: false };
  }

  const players = state.players.map((p) => ({
    ...p,
    tokens: p.tokens.map((t) => ({ ...t })),
  }));
  const current = players[state.currentTurnIndex];
  current.turnsTaken += 1;
  const newConsecutiveSixes = diceValue === 6 ? state.consecutiveSixes + 1 : 0;
  if (diceValue === 6) {
    current.sixesRolled += 1;
  }

  // Classic triple-6 penalty: forfeit turn immediately
  if (newConsecutiveSixes >= 3) {
    const nextIdx = findNextActivePlayerIndex(players, state.currentTurnIndex);
    const nextPlayer = players[nextIdx];
    return {
      forfeitedTripleSix: true,
      noValidMoves: false,
      nextState: {
        ...state,
        players,
        diceValue,
        lastRollId: state.lastRollId + 1,
        consecutiveSixes: 0,
        validTokenIds: [],
        currentTurnIndex: nextIdx,
        phase: 'roll',
        turnCount: state.turnCount + 1,
        statusMessage: `Three 6s! ${current.name} forfeits turn · ${nextPlayer.name} to roll`,
      },
    };
  }

  const validTokenIds = getValidTokenIds(current, diceValue);

  if (validTokenIds.length === 0) {
    const keepsTurn = false;
    const nextIdx = keepsTurn
      ? state.currentTurnIndex
      : findNextActivePlayerIndex(players, state.currentTurnIndex);
    const nextPlayer = players[nextIdx];
    return {
      forfeitedTripleSix: false,
      noValidMoves: true,
      nextState: {
        ...state,
        players,
        diceValue,
        lastRollId: state.lastRollId + 1,
        consecutiveSixes: 0,
        validTokenIds: [],
        currentTurnIndex: nextIdx,
        phase: 'roll',
        turnCount: state.turnCount + 1,
        statusMessage: `${current.name} rolled ${diceValue} · No moves · ${nextPlayer.name}'s turn`,
      },
    };
  }

  return {
    forfeitedTripleSix: false,
    noValidMoves: false,
    nextState: {
      ...state,
      players,
      diceValue,
      lastRollId: state.lastRollId + 1,
      consecutiveSixes: newConsecutiveSixes,
      validTokenIds,
      phase: 'move',
      statusMessage: `${current.name} rolled ${diceValue} — Choose a token`,
    },
  };
}

export interface MoveResult {
  nextState: GameState;
  valid: boolean;
}

export function applyTokenMove(state: GameState, tokenId: number): MoveResult {
  if (
    state.phase !== 'move' ||
    state.diceValue === null ||
    !state.validTokenIds.includes(tokenId) ||
    state.finishedAt !== null
  ) {
    return { nextState: state, valid: false };
  }

  const dice = state.diceValue;
  const players = state.players.map((p) => ({
    ...p,
    tokens: p.tokens.map((t) => ({ ...t })),
  }));
  const current = players[state.currentTurnIndex];
  const token = current.tokens.find((t) => t.id === tokenId);
  if (!token) return { nextState: state, valid: false };

  const fromProgress = token.progress;
  const exitedBase = fromProgress === -1;
  const toProgress = exitedBase ? 0 : fromProgress + dice;
  token.progress = toProgress;

  // Check captures on outer track non-safe squares
  const captured: { color: PlayerColor; tokenId: number }[] = [];
  const destTrackIdx = progressToTrackIndex(current.color, toProgress);
  if (destTrackIdx !== null && !isTrackIndexSafe(destTrackIdx)) {
    for (const opponent of players) {
      if (opponent.id === current.id) continue;
      for (const oppToken of opponent.tokens) {
        const oppTrackIdx = progressToTrackIndex(opponent.color, oppToken.progress);
        if (oppTrackIdx === destTrackIdx) {
          oppToken.progress = -1;
          captured.push({ color: opponent.color, tokenId: oppToken.id });
          current.captures += 1;
        }
      }
    }
  }

  const reachedHome = toProgress === FINISH_PROGRESS;
  const finishOrder = [...state.finishOrder];

  let playerFinishedNow = false;
  if (current.tokens.every((t) => t.progress === FINISH_PROGRESS) && current.finishRank === null) {
    playerFinishedNow = true;
    finishOrder.push(current.color);
    current.finishRank = finishOrder.length;
  }

  const winnerColor = finishOrder.length > 0 ? finishOrder[0] : null;
  const gameFinished = playerFinishedNow && finishOrder.length === 1;

  // Auto-rank remaining players by furthest progress for clean scoreboard
  if (gameFinished) {
    const remaining = players
      .filter((p) => p.finishRank === null)
      .sort((a, b) => {
        const aScore = a.tokens.reduce((s, t) => s + Math.max(0, t.progress + 1), 0);
        const bScore = b.tokens.reduce((s, t) => s + Math.max(0, t.progress + 1), 0);
        return bScore - aScore;
      });
    let nextRank = finishOrder.length + 1;
    for (const p of remaining) {
      p.finishRank = nextRank++;
      finishOrder.push(p.color);
    }

    return {
      valid: true,
      nextState: {
        ...state,
        players,
        validTokenIds: [],
        phase: 'finished',
        winnerColor,
        finishOrder,
        finishedAt: Date.now(),
        consecutiveSixes: 0,
        statusMessage: `${current.name} wins the match!`,
        lastMove: {
          playerId: current.id,
          color: current.color,
          tokenId,
          fromProgress,
          toProgress,
          dice,
          captured,
          reachedHome,
          exitedBase,
          extraTurn: false,
          timestamp: Date.now(),
        },
      },
    };
  }

  const extraTurn = dice === 6 || captured.length > 0 || reachedHome;
  const nextIdx = extraTurn
    ? state.currentTurnIndex
    : findNextActivePlayerIndex(players, state.currentTurnIndex);
  const nextPlayer = players[nextIdx];

  let statusMessage = `${nextPlayer.name}'s turn — Roll the dice`;
  if (captured.length > 0) {
    statusMessage = `${current.name} captured ${captured.length > 1 ? `${captured.length} tokens` : 'a token'}! Bonus roll`;
  } else if (reachedHome) {
    statusMessage = `${current.name} brought a token home! Bonus roll`;
  } else if (dice === 6) {
    statusMessage = `${current.name} rolled a 6 — Bonus roll!`;
  }

  return {
    valid: true,
    nextState: {
      ...state,
      players,
      currentTurnIndex: nextIdx,
      phase: 'roll',
      validTokenIds: [],
      consecutiveSixes: dice === 6 ? state.consecutiveSixes : 0,
      finishOrder,
      winnerColor,
      turnCount: extraTurn ? state.turnCount : state.turnCount + 1,
      statusMessage,
      lastMove: {
        playerId: current.id,
        color: current.color,
        tokenId,
        fromProgress,
        toProgress,
        dice,
        captured,
        reachedHome,
        exitedBase,
        extraTurn,
        timestamp: Date.now(),
      },
    },
  };
}

/** Smart heuristic AI move selector */
export function pickAIMove(
  state: GameState,
  difficulty: AIDifficulty = 'smart'
): number {
  const valid = state.validTokenIds;
  if (valid.length === 0) return -1;
  if (valid.length === 1) return valid[0];
  if (difficulty === 'easy') {
    return valid[Math.floor(Math.random() * valid.length)];
  }

  const current = state.players[state.currentTurnIndex];
  const dice = state.diceValue ?? 1;

  const dangerScoreAt = (trackIdx: number): number => {
    if (isTrackIndexSafe(trackIdx)) return 0;
    let threats = 0;
    for (const opp of state.players) {
      if (opp.id === current.id) continue;
      for (const oppTok of opp.tokens) {
        const oppIdx = progressToTrackIndex(opp.color, oppTok.progress);
        if (oppIdx === null) continue;
        const dist = (trackIdx - oppIdx + 52) % 52;
        if (dist >= 1 && dist <= 6) {
          threats += 1;
        }
      }
    }
    return threats;
  };

  let bestId = valid[0];
  let bestScore = -Infinity;

  for (const tokId of valid) {
    const token = current.tokens.find((t) => t.id === tokId)!;
    const fromP = token.progress;
    const toP = fromP === -1 ? 0 : fromP + dice;
    let score = 0;

    // 1. Finishing home is highest priority
    if (toP === FINISH_PROGRESS) score += 200;

    // 2. Entering the safe home stretch
    if (fromP <= MAX_OUTER_PROGRESS && toP > MAX_OUTER_PROGRESS) score += 75;

    // 3. Bringing a token out of base on a 6
    if (fromP === -1) score += difficulty === 'master' ? 92 : 80;

    const fromTrack = progressToTrackIndex(current.color, fromP);
    const toTrack = progressToTrackIndex(current.color, toP);

    if (toTrack !== null) {
      // 4. Capturing an opponent token
      if (!isTrackIndexSafe(toTrack)) {
        let captureCount = 0;
        for (const opp of state.players) {
          if (opp.id === current.id) continue;
          for (const oppTok of opp.tokens) {
            if (progressToTrackIndex(opp.color, oppTok.progress) === toTrack) {
              captureCount += 1;
              // Prefer capturing tokens further along!
              score += 120 + oppTok.progress * 0.8;
            }
          }
        }
        if (captureCount > 0 && difficulty === 'master') score += 25;
      }

      // 5. Safe zone bonus
      if (isTrackIndexSafe(toTrack)) {
        score += 36;
      }

      // 6. Avoid landing in immediate capture danger (stronger in master)
      const destDanger = dangerScoreAt(toTrack);
      score -= destDanger * (difficulty === 'master' ? 38 : 22);
    }

    // 7. Escape existing danger
    if (fromTrack !== null) {
      const curDanger = dangerScoreAt(fromTrack);
      if (curDanger > 0) {
        score += curDanger * (difficulty === 'master' ? 42 : 24);
      }
    }

    // 8. Slight preference for advancing lead tokens
    score += toP * 0.55;

    // Add tiny jitter in smart mode so play feels organic
    if (difficulty === 'smart') {
      score += Math.random() * 6;
    }

    if (score > bestScore) {
      bestScore = score;
      bestId = tokId;
    }
  }

  return bestId;
}

export function getPlayerFinishedCount(player: PlayerState): number {
  return player.tokens.filter((t) => t.progress === FINISH_PROGRESS).length;
}
