'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Flame, Heart, Keyboard, Timer } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  getStoredGameScores,
  saveStoredGameScore,
} from '@/lib/storage/local';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { GameScoreRecord } from '@/lib/supabase/types';

type GameType = GameScoreRecord['game_type'];

const WORD_BANK_FA = [
  'آسمان', 'کتاب', 'سریع', 'نارنجی', 'تمرین', 'برنامه', 'پنجره', 'مهارت',
  'ستاره', 'نوشتن', 'فناوری', 'کیبورد', 'دریا', 'کوه', 'صبح', 'انرژی',
  'تلاش', 'دقت', 'امید', 'ساختن', 'شبکه', 'دانش', 'زیبا', 'آرامش',
];

const WORD_BANK_EN = [
  'focus', 'orange', 'typing', 'keyboard', 'rhythm', 'speed', 'fluent', 'clean',
  'window', 'coding', 'bright', 'stream', 'lesson', 'puzzle', 'signal', 'memory',
  'planet', 'forest', 'coffee', 'simple', 'stable', 'canvas', 'bridge', 'spark',
];

const MEMORY_PHRASES_FA = [
  'تمرین روزانه کلید موفقیت است',
  'دقت بالا سرعت را می‌سازد',
  'تایپ ده‌انگشتی کار را ساده می‌کند',
  'آرامش ذهن تمرکز را افزایش می‌دهد',
];

const MEMORY_PHRASES_EN = [
  'steady rhythm creates lasting speed',
  'focus on accuracy before rushing',
  'practice daily to build muscle memory',
  'clean habits make typing effortless',
];

interface FallingItem {
  id: number;
  word: string;
  xPct: number;
  yPct: number;
}

export function GamesClient() {
  const { t, user, pushToast } = useApp();
  const [activeGame, setActiveGame] = useState<GameType>('falling_words');
  const [gameLang, setGameLang] = useState<'fa' | 'en'>('fa');
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(45);
  const [typedInput, setTypedInput] = useState('');

  // Falling words state
  const [fallingItems, setFallingItems] = useState<FallingItem[]>([]);
  const nextIdRef = useRef(1);

  // Word race & Letter hunt & Memory state
  const [targetWord, setTargetWord] = useState('');
  const [targetLetter, setTargetLetter] = useState('ا');
  const [memoryVisible, setMemoryVisible] = useState(true);
  const [memoryPhrase, setMemoryPhrase] = useState('');

  const [bestScores, setBestScores] = useState<Record<GameType, number>>({
    falling_words: 0,
    word_race: 0,
    letter_hunt: 0,
    memory_typing: 0,
  });

  const refreshBestScores = useCallback(async () => {
    const local = getStoredGameScores();
    const map: Record<GameType, number> = {
      falling_words: 0,
      word_race: 0,
      letter_hunt: 0,
      memory_typing: 0,
    };
    for (const s of local) {
      map[s.game_type] = Math.max(map[s.game_type], s.score);
    }

    const supabase = getSupabaseBrowserClient();
    if (supabase && user) {
      const { data } = await supabase
        .from('game_scores')
        .select('game_type, score')
        .eq('user_id', user.id);
      if (data) {
        for (const row of data as Array<{ game_type: GameType; score: number }>) {
          map[row.game_type] = Math.max(map[row.game_type], row.score);
        }
      }
    }
    setBestScores(map);
  }, [user]);

  useEffect(() => {
    void refreshBestScores();
  }, [refreshBestScores]);

  const persistScore = useCallback(
    async (finalScore: number, gameType: GameType) => {
      const rec: GameScoreRecord = {
        game_type: gameType,
        language: gameLang,
        score: Math.max(0, finalScore),
        wpm: Math.min(200, Math.round(finalScore / 5)),
        accuracy: 100,
        created_at: new Date().toISOString(),
      };
      saveStoredGameScore(rec);

      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        await supabase.from('game_scores').insert({
          user_id: user.id,
          game_type: rec.game_type,
          language: rec.language,
          score: rec.score,
          wpm: rec.wpm,
          accuracy: rec.accuracy,
        });
      }
      await refreshBestScores();
    },
    [gameLang, refreshBestScores, user]
  );

  const wordBank = useMemo(
    () => (gameLang === 'fa' ? WORD_BANK_FA : WORD_BANK_EN),
    [gameLang]
  );

  const pickRandomWord = useCallback(
    () => wordBank[Math.floor(Math.random() * wordBank.length)],
    [wordBank]
  );

  const pickRandomLetter = useCallback(() => {
    const chars =
      gameLang === 'fa'
        ? 'ابپتثجچحخدذرزسشصضطظعغفقکگلمنوهی'
        : 'abcdefghijklmnopqrstuvwxyz';
    return chars[Math.floor(Math.random() * chars.length)];
  }, [gameLang]);

  const pickMemoryPhrase = useCallback(() => {
    const list = gameLang === 'fa' ? MEMORY_PHRASES_FA : MEMORY_PHRASES_EN;
    return list[Math.floor(Math.random() * list.length)];
  }, [gameLang]);

  const endGame = useCallback(
    (finalScore: number, gameType: GameType) => {
      setRunning(false);
      setGameOver(true);
      void persistScore(finalScore, gameType);
      pushToast({ message: `${t.games.gameOver} ${finalScore}`, variant: 'success' });
    },
    [persistScore, pushToast, t.games.gameOver]
  );

  const startGame = () => {
    setScore(0);
    setCombo(0);
    setLives(3);
    setTypedInput('');
    setGameOver(false);
    setRunning(true);

    if (activeGame === 'falling_words') {
      setFallingItems([
        {
          id: nextIdRef.current++,
          word: pickRandomWord(),
          xPct: 20 + Math.random() * 60,
          yPct: 5,
        },
      ]);
    } else if (activeGame === 'word_race') {
      setTimeLeft(45);
      setTargetWord(pickRandomWord());
    } else if (activeGame === 'letter_hunt') {
      setTimeLeft(45);
      setTargetLetter(pickRandomLetter());
    } else if (activeGame === 'memory_typing') {
      const phrase = pickMemoryPhrase();
      setMemoryPhrase(phrase);
      setMemoryVisible(true);
      setTimeLeft(45);
    }
  };

  // Hide memory phrase after 3 seconds when memory game starts or advances
  useEffect(() => {
    if (!running || activeGame !== 'memory_typing' || !memoryVisible) return;
    const id = window.setTimeout(() => setMemoryVisible(false), 3000);
    return () => window.clearTimeout(id);
  }, [running, activeGame, memoryVisible, memoryPhrase]);

  // Countdown timer for timed games
  useEffect(() => {
    if (!running || activeGame === 'falling_words') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          endGame(score, activeGame);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activeGame, endGame, score]);

  // Falling words loop
  useEffect(() => {
    if (!running || activeGame !== 'falling_words') return;
    let lastTime = performance.now();
    let spawnAcc = 0;
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      spawnAcc += dt;

      let lostLife = 0;
      setFallingItems((prev) => {
        const speed = 11 + Math.min(20, score / 40);
        const moved = prev
          .map((item) => ({ ...item, yPct: item.yPct + speed * dt }))
          .filter((item) => {
            if (item.yPct >= 92) {
              lostLife += 1;
              return false;
            }
            return true;
          });

        if (spawnAcc > 2.2) {
          spawnAcc = 0;
          moved.push({
            id: nextIdRef.current++,
            word: pickRandomWord(),
            xPct: 12 + Math.random() * 76,
            yPct: 4,
          });
        }
        return moved;
      });

      if (lostLife > 0) {
        setLives((prevLives) => {
          const next = prevLives - lostLife;
          if (next <= 0) {
            endGame(score, 'falling_words');
            return 0;
          }
          return next;
        });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [running, activeGame, score, pickRandomWord, endGame]);

  // Letter hunt keyboard listener
  useEffect(() => {
    if (!running || activeGame !== 'letter_hunt') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.length !== 1) return;
      if (e.key.toLowerCase() === targetLetter.toLowerCase()) {
        setScore((s) => s + 10);
        setCombo((c) => c + 1);
        setTargetLetter(pickRandomLetter());
      } else {
        setCombo(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [running, activeGame, targetLetter, pickRandomLetter]);

  const handleGameInput = (val: string) => {
    setTypedInput(val);
    const trimmed = val.trim();

    if (activeGame === 'falling_words') {
      const hit = fallingItems.find((item) => item.word === trimmed);
      if (hit) {
        setFallingItems((prev) => prev.filter((item) => item.id !== hit.id));
        setScore((s) => s + 15 + combo * 2);
        setCombo((c) => c + 1);
        setTypedInput('');
      }
    } else if (activeGame === 'word_race') {
      if (trimmed === targetWord) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setScore((s) => s + 10 * Math.min(5, 1 + Math.floor(nextCombo / 3)));
        setTargetWord(pickRandomWord());
        setTypedInput('');
      }
    } else if (activeGame === 'memory_typing') {
      if (!memoryVisible && trimmed === memoryPhrase) {
        setScore((s) => s + 40);
        setCombo((c) => c + 1);
        setTypedInput('');
        setMemoryPhrase(pickMemoryPhrase());
        setMemoryVisible(true);
      }
    }
  };

  const gameMeta: Array<{
    id: GameType;
    title: string;
    desc: string;
  }> = [
    { id: 'falling_words', title: t.games.fallingWords, desc: t.games.fallingDesc },
    { id: 'word_race', title: t.games.wordRace, desc: t.games.raceDesc },
    { id: 'letter_hunt', title: t.games.letterHunt, desc: t.games.huntDesc },
    { id: 'memory_typing', title: t.games.memoryTyping, desc: t.games.memoryDesc },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            {t.games.title}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">{t.games.subtitle}</p>
        </div>

        <div className="inline-flex rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1">
          {(['fa', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                setRunning(false);
                setGameLang(lang);
              }}
              className={`rounded-[9px] px-3 py-1.5 text-xs font-medium cursor-pointer ${
                gameLang === lang
                  ? 'bg-[var(--brand-orange)] text-white'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {lang === 'fa' ? t.common.persian : t.common.english}
            </button>
          ))}
        </div>
      </div>

      {/* Game Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {gameMeta.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setRunning(false);
              setGameOver(false);
              setActiveGame(g.id);
            }}
            className={`rounded-[14px] border p-4 text-start transition-colors cursor-pointer ${
              activeGame === g.id
                ? 'border-[var(--brand-orange)] bg-[var(--brand-orange-soft)]'
                : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand-orange)]'
            }`}
          >
            <div className="font-semibold text-sm text-[var(--text)]">
              {g.title}
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">
              {g.desc}
            </p>
            <div className="mt-2 text-xs font-medium text-[var(--brand-orange-text)] tabular-nums">
              {t.games.bestScore}: {bestScores[g.id]}
            </div>
          </button>
        ))}
      </div>

      {/* Active Game Arena */}
      <Card className="rounded-[20px]">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <CardTitle className="text-lg">
            {gameMeta.find((x) => x.id === activeGame)?.title}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[var(--brand-orange)]" aria-hidden="true" />
              {t.games.score}: <strong>{score}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[var(--brand-orange)]" aria-hidden="true" />
              {t.games.combo}: <strong>{combo}x</strong>
            </span>
            {activeGame === 'falling_words' ? (
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                {t.games.lives}: <strong>{lives}</strong>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Timer className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <strong>{timeLeft}s</strong>
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-5">
          {!running ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
              {gameOver ? (
                <>
                  <h3 className="text-xl font-bold text-[var(--text)]">
                    {t.games.gameOver}
                  </h3>
                  <p className="text-base font-semibold text-[var(--brand-orange-text)] tabular-nums">
                    {t.games.score}: {score}
                  </p>
                </>
              ) : (
                <Keyboard
                  className="h-10 w-10 text-[var(--brand-orange)]"
                  aria-hidden="true"
                />
              )}
              <Button type="button" size="lg" onClick={startGame}>
                {gameOver ? t.games.playAgain : t.games.startGame}
              </Button>
            </div>
          ) : (
            <>
              {activeGame === 'falling_words' && (
                <div className="relative h-72 w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface-muted)]">
                  {fallingItems.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        left: `${item.xPct}%`,
                        top: `${item.yPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="absolute rounded-[10px] border border-[var(--brand-orange)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)] shadow-[var(--shadow-sm)]"
                    >
                      {item.word}
                    </div>
                  ))}
                  <div className="absolute bottom-0 inset-x-0 h-1 bg-[#DC2626]/50" />
                </div>
              )}

              {activeGame === 'word_race' && (
                <div className="py-10 text-center">
                  <div className="text-3xl sm:text-4xl font-bold text-[var(--text)]">
                    {targetWord}
                  </div>
                </div>
              )}

              {activeGame === 'letter_hunt' && (
                <div className="py-10 text-center space-y-3">
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[20px] border-2 border-[var(--brand-orange)] bg-[var(--brand-orange-soft)] text-5xl font-bold text-[var(--brand-orange-text)]">
                    {targetLetter}
                  </div>
                </div>
              )}

              {activeGame === 'memory_typing' && (
                <div className="py-8 text-center">
                  {memoryVisible ? (
                    <div className="text-xl sm:text-2xl font-semibold text-[var(--brand-orange-text)]">
                      {memoryPhrase}
                    </div>
                  ) : (
                    <div className="text-sm text-[var(--text-muted)]">
                      {t.games.memoryDesc}
                    </div>
                  )}
                </div>
              )}

              {activeGame !== 'letter_hunt' && (
                <div className="flex flex-col sm:flex-row gap-3">
                  <Input
                    autoFocus
                    dir={gameLang === 'en' ? 'ltr' : 'rtl'}
                    value={typedInput}
                    onChange={(e) => handleGameInput(e.target.value)}
                    placeholder={t.games.typeHere}
                    aria-label={t.games.typeHere}
                    disabled={activeGame === 'memory_typing' && memoryVisible}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => endGame(score, activeGame)}
                  >
                    {t.games.stopGame}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
