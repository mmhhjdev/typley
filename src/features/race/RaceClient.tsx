'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Check, Copy, Flag, Play, Users } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { STATIC_PRACTICE_TEXTS } from '@/content/texts';
import { calculateAccuracy, calculateNetWpm } from '@/lib/scoring/metrics';
import { compareTypedChar } from '@/lib/scoring/persian';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

interface RacePlayer {
  id: string;
  name: string;
  progress: number;
  wpm: number;
  accuracy: number;
  finishedAt: number | null;
}

type RoomPhase = 'lobby' | 'waiting' | 'countdown' | 'running' | 'finished';

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function RaceClient() {
  const { t, user, profile, typingSettings, pushToast } = useApp();

  const [playerName, setPlayerName] = useState(
    profile?.display_name ?? 'تایپیست مهمان'
  );
  const [joinCode, setJoinCode] = useState('');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<RoomPhase>('lobby');
  const [countdownNum, setCountdownNum] = useState(3);
  const [copied, setCopied] = useState(false);

  const [players, setPlayers] = useState<Record<string, RacePlayer>>({});
  const [raceText, setRaceText] = useState(STATIC_PRACTICE_TEXTS[0]);
  const [typed, setTyped] = useState('');

  const selfIdRef = useRef<string>(
    user?.id ??
      (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `guest-${Date.now()}`)
  );
  const channelRef = useRef<RealtimeChannel | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (profile?.display_name) {
      setPlayerName(profile.display_name);
    }
  }, [profile?.display_name]);

  const disconnectChannel = useCallback(() => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && channelRef.current) {
      void supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => disconnectChannel();
  }, [disconnectChannel]);

  const connectToRoom = useCallback(
    async (code: string, hostFlag: boolean) => {
      const normalizedCode = code.trim().toUpperCase();
      if (normalizedCode.length < 4) return;

      disconnectChannel();
      setRoomCode(normalizedCode);
      setIsHost(hostFlag);
      setPhase('waiting');
      setTyped('');

      const selfId = user?.id ?? selfIdRef.current;
      selfIdRef.current = selfId;

      const initialSelf: RacePlayer = {
        id: selfId,
        name: playerName.trim() || 'تایپیست',
        progress: 0,
        wpm: 0,
        accuracy: 100,
        finishedAt: null,
      };
      setPlayers({ [selfId]: initialSelf });

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;

      // Persist race room when user is authenticated
      if (user) {
        if (hostFlag) {
          const { data: createdRace } = await supabase
            .from('races')
            .insert({
              code: normalizedCode,
              host_id: user.id,
              text_id: raceText.id,
              text_body: raceText.body,
              language: raceText.language,
              status: 'waiting',
            })
            .select('id')
            .maybeSingle();

          if (createdRace?.id) {
            await supabase.from('race_participants').upsert({
              race_id: createdRace.id,
              user_id: user.id,
              display_name: initialSelf.name,
            });
          }
        }
      }

      const channel = supabase.channel(`race:${normalizedCode}`, {
        config: {
          presence: { key: selfId },
          broadcast: { self: true },
        },
      });

      channel
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState<RacePlayer>();
          setPlayers((prev) => {
            const next: Record<string, RacePlayer> = { ...prev };
            for (const [key, list] of Object.entries(state)) {
              const latest = list[0];
              if (latest) {
                next[key] = prev[key] ?? latest;
              }
            }
            return next;
          });
        })
        .on('broadcast', { event: 'race:start' }, ({ payload }) => {
          if (payload?.textId) {
            const found = STATIC_PRACTICE_TEXTS.find(
              (x) => x.id === payload.textId
            );
            if (found) setRaceText(found);
          }
          setTyped('');
          setCountdownNum(3);
          setPhase('countdown');
        })
        .on('broadcast', { event: 'race:progress' }, ({ payload }) => {
          const p = payload as RacePlayer | undefined;
          if (!p?.id) return;
          setPlayers((prev) => ({
            ...prev,
            [p.id]: p,
          }));
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track(initialSelf);
          }
        });

      channelRef.current = channel;
    },
    [disconnectChannel, playerName, raceText.body, raceText.id, raceText.language, user]
  );

  // Countdown tick -> running
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdownNum <= 0) {
      startTimeRef.current = performance.now();
      setPhase('running');
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdownNum((c) => c - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, countdownNum]);

  const handleStartRace = async () => {
    const picked =
      STATIC_PRACTICE_TEXTS[
        Math.floor(Math.random() * STATIC_PRACTICE_TEXTS.length)
      ];
    setRaceText(picked);

    if (channelRef.current) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'race:start',
        payload: { textId: picked.id },
      });
    } else {
      setTyped('');
      setCountdownNum(3);
      setPhase('countdown');
    }
  };

  const handleTypingChange = (val: string) => {
    if (phase !== 'running') return;
    const clipped = val.slice(0, raceText.body.length);
    setTyped(clipped);

    let correct = 0;
    for (let i = 0; i < clipped.length; i++) {
      if (
        compareTypedChar(
          raceText.body[i],
          clipped[i],
          typingSettings.persianNormalization
        )
      ) {
        correct += 1;
      }
    }

    const elapsedMs = Math.max(
      500,
      performance.now() - (startTimeRef.current ?? performance.now())
    );
    const wpm = calculateNetWpm(correct, elapsedMs);
    const accuracy = calculateAccuracy(correct, clipped.length);
    const progress = Math.min(
      100,
      Math.round((clipped.length / raceText.body.length) * 100)
    );
    const finishedAt =
      clipped.length >= raceText.body.length ? Date.now() : null;

    const updatedSelf: RacePlayer = {
      id: selfIdRef.current,
      name: playerName.trim() || 'تایپیست',
      progress,
      wpm,
      accuracy,
      finishedAt,
    };

    setPlayers((prev) => ({ ...prev, [selfIdRef.current]: updatedSelf }));

    if (channelRef.current) {
      void channelRef.current.send({
        type: 'broadcast',
        event: 'race:progress',
        payload: updatedSelf,
      });
    }

    if (finishedAt) {
      setPhase('finished');
    }
  };

  const sortedPlayers = useMemo(() => {
    return Object.values(players).sort((a, b) => {
      if (a.finishedAt && b.finishedAt) return a.finishedAt - b.finishedAt;
      if (a.finishedAt) return -1;
      if (b.finishedAt) return 1;
      if (b.progress !== a.progress) return b.progress - a.progress;
      return b.wpm - a.wpm;
    });
  }, [players]);

  const handleCopyCode = async () => {
    if (!roomCode) return;
    await navigator.clipboard.writeText(roomCode);
    setCopied(true);
    pushToast({ message: t.race.copied });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.race.title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-muted)]">
          {t.race.subtitle}
        </p>
      </div>

      {phase === 'lobby' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.race.createRoom}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={t.race.yourName}
                aria-label={t.race.yourName}
              />
              <Button
                type="button"
                className="w-full"
                onClick={() => void connectToRoom(generateRoomCode(), true)}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{t.race.createRoom}</span>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.race.joinRoom}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={t.race.roomCodePlaceholder}
                aria-label={t.race.roomCodePlaceholder}
                dir="ltr"
              />
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={joinCode.trim().length < 4}
                onClick={() => void connectToRoom(joinCode, false)}
              >
                <span>{t.race.joinRoom}</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Room Header */}
          <Card>
            <CardContent className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-sm text-[var(--text-muted)]">
                  {t.race.realtimeNote}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 font-mono text-sm font-bold text-[var(--brand-orange-text)] cursor-pointer"
                >
                  <span>{roomCode}</span>
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className="flex items-center gap-2">
                {phase === 'waiting' && isHost && (
                  <Button type="button" size="sm" onClick={handleStartRace}>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{t.race.startRace}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    disconnectChannel();
                    setPhase('lobby');
                    setRoomCode(null);
                  }}
                >
                  {t.race.leaveRoom}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Real-time Progress Bars */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.race.progress}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {sortedPlayers.map((p, idx) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[var(--text)]">
                      {idx + 1}. {p.name}
                    </span>
                    <span className="tabular-nums text-[var(--text-muted)]">
                      {p.wpm} WPM · {p.accuracy}% · {p.progress}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full bg-[var(--brand-orange)] transition-all duration-150"
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Race Text / Countdown */}
          <Card className="rounded-[20px]">
            <CardContent className="p-6 space-y-4">
              {phase === 'waiting' && (
                <p className="text-center text-sm text-[var(--text-muted)] py-6">
                  {t.race.waiting}
                </p>
              )}

              {phase === 'countdown' && (
                <div className="text-center py-8 space-y-2">
                  <p className="text-sm text-[var(--text-muted)]">
                    {t.race.countdown}
                  </p>
                  <div className="text-5xl font-bold text-[var(--brand-orange-text)] tabular-nums">
                    {countdownNum}
                  </div>
                </div>
              )}

              {(phase === 'running' || phase === 'finished') && (
                <>
                  <div
                    dir={raceText.language === 'en' ? 'ltr' : 'rtl'}
                    className={`text-xl leading-[2] ${
                      raceText.language === 'en'
                        ? 'font-typing-en'
                        : 'font-typing-fa'
                    }`}
                  >
                    {Array.from(raceText.body).map((ch, idx) => {
                      const isTyped = idx < typed.length;
                      const isOk =
                        isTyped &&
                        compareTypedChar(
                          ch,
                          typed[idx],
                          typingSettings.persianNormalization
                        );
                      return (
                        <span
                          key={idx}
                          className={
                            isTyped
                              ? isOk
                                ? 'text-[var(--typing-correct-text)] bg-[var(--typing-correct-bg)]'
                                : 'text-[var(--typing-wrong-text)] bg-[var(--typing-wrong-bg)] underline'
                              : 'text-[var(--typing-untyped)]'
                          }
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </div>

                  {phase === 'running' ? (
                    <Input
                      autoFocus
                      dir={raceText.language === 'en' ? 'ltr' : 'rtl'}
                      value={typed}
                      onChange={(e) => handleTypingChange(e.target.value)}
                      placeholder={t.games.typeHere}
                    />
                  ) : (
                    <div className="flex items-center justify-center gap-2 pt-2 text-sm font-semibold text-[#16A34A]">
                      <Flag className="h-4 w-4" aria-hidden="true" />
                      <span>{t.race.finished}</span>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
