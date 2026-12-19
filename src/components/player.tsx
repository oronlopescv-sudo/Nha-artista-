'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { IconPlay, IconPause, IconNext, IconPrev, IconVolume } from '@/components/icons';
import { Monogram } from '@/components/ui';

export type Song = {
  id: number;
  title: string;
  artist: string;
  artistSlug?: string;
  src: string;
  thumb?: string | null;
};

type PlayerCtx = {
  queue: Song[];
  index: number;
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playQueue: (list: Song[], start: number) => void;
  toggle: () => void;
  togglePlay: (list: Song[], i: number) => void;
  seek: (t: number) => void;
  setVolume: (v: number) => void;
  next: () => void;
  prev: () => void;
};

const Ctx = createContext<PlayerCtx | null>(null);

export function usePlayer(): PlayerCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePlayer fora do PlayerProvider');
  return ctx;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);

  const ensureAudio = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'metadata';
      el.volume = 1;
      el.addEventListener('ended', () => {
        setPlaying(false);
        setCurrentTime(0);
      });
      el.addEventListener('timeupdate', () => setCurrentTime(el.currentTime));
      el.addEventListener('loadedmetadata', () => setDuration(el.duration || 0));
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const play = useCallback(
    (song: Song) => {
      const el = ensureAudio();
      el.src = song.src;
      el.volume = volume;
      setDuration(0);
      setCurrentTime(0);
      if (typeof navigator !== 'undefined' && navigator.mediaSession) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: song.title,
            artist: song.artist,
          });
        } catch {
          /* sem mediaSession */
        }
      }
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    },
    [ensureAudio, volume],
  );

  const playQueue = useCallback(
    (list: Song[], start: number) => {
      if (!list.length) return;
      const i = Math.max(0, Math.min(start, list.length - 1));
      setQueue(list);
      setIndex(i);
      play(list[i]);
      fetch(`/api/works/${list[i].id}/play`, { method: 'POST' }).catch(() => {});
    },
    [play],
  );

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || index < 0) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [index, playing]);

  const togglePlay = useCallback(
    (list: Song[], i: number) => {
      if (index >= 0 && list[index]?.id && queue[index]?.id === list[i]?.id && index === i) {
        toggle();
        return;
      }
      playQueue(list, i);
    },
    [index, playQueue, queue, toggle],
  );

  const seek = useCallback((t: number) => {
    const el = audioRef.current;
    if (el) el.currentTime = t;
  }, []);

  const setVolume = useCallback(
    (v: number) => {
      const el = audioRef.current;
      if (el) el.volume = v;
      setVolumeState(v);
    },
    [],
  );

  const next = useCallback(() => {
    if (index < queue.length - 1) {
      const i = index + 1;
      setIndex(i);
      play(queue[i]);
      fetch(`/api/works/${queue[i].id}/play`, { method: 'POST' }).catch(() => {});
    } else {
      ensureAudio().pause();
      setPlaying(false);
      seek(0);
    }
  }, [ensureAudio, index, play, queue, seek]);

  const prev = useCallback(() => {
    if (index > 0) {
      const i = index - 1;
      setIndex(i);
      play(queue[i]);
      fetch(`/api/works/${queue[i].id}/play`, { method: 'POST' }).catch(() => {});
    }
  }, [index, play, queue]);

  /* barra visível → dá espaço no fundo da página */
  useEffect(() => {
    document.body.classList.toggle('has-player', index >= 0);
    return () => document.body.classList.remove('has-player');
  }, [index]);

  const value = useMemo(
    () => ({
      queue, index, playing, currentTime, duration, volume,
      playQueue, toggle, togglePlay, seek, setVolume, next, prev,
    }),
    [queue, index, playing, currentTime, duration, volume, playQueue, toggle, togglePlay, seek, setVolume, next, prev],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function fmt(t: number): string {
  if (!Number.isFinite(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Barra global de leitura — aparece só quando há música ativa. */
export function PlayerBar() {
  const { queue, index, playing, currentTime, duration, volume, toggle, seek, setVolume, next, prev } = usePlayer();

  if (index < 0 || !queue[index]) return null;
  const song = queue[index];
  const hasPrev = index > 0;
  const hasNext = index < queue.length - 1;

  return (
    <div className="playerbar" role="region" aria-label="Leitor de música">
      <div className="row">
        {song.thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="thumb" src={song.thumb} alt="" />
        ) : (
          <Monogram name={song.artist} className="thumb monogram" />
        )}
        <div className="meta">
          <div className="t">{song.title}</div>
          <div className="a">{song.artist}</div>
        </div>
        <button className="pbtn" onClick={prev} disabled={!hasPrev} aria-label="Anterior">
          <IconPrev />
        </button>
        <button className="pbtn gold" onClick={toggle} aria-label={playing ? 'Pausar' : 'Reproduzir'}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <button className="pbtn" onClick={next} disabled={!hasNext} aria-label="Seguinte">
          <IconNext />
        </button>
        <div className="player-seek">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Progresso"
          />
          <span className="player-time">
            {fmt(currentTime)} / {fmt(duration)}
          </span>
        </div>
        <div className="player-vol">
          <IconVolume size={18} />
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
          />
        </div>
      </div>
    </div>
  );
}
