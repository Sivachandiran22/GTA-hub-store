'use client';

import React, { useState } from 'react';
import { Play } from 'lucide-react';

/** A YouTube picture that turns into the player on click, so nothing loads from YouTube's player before that. */
export default function VideoTile({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={`${title} video`}
        className="aspect-video w-full rounded-2xl"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play the ${title} video`} className="photo group relative block aspect-video w-full cursor-pointer rounded-2xl">
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
      <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <span className="inline-flex h-14 w-20 items-center justify-center rounded-2xl bg-[#ff0033] text-white transition-transform group-hover:scale-105">
          <Play className="h-7 w-7 fill-current" />
        </span>
      </span>
    </button>
  );
}
