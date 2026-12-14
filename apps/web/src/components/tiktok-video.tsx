"use client";

import { useState } from "react";
import { Play } from "lucide-react";

export function TikTokVideo({ id, title }: { id: string; title: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="mt-4">
      {show ? (
        <iframe
          title={`TikTok video: ${title}`}
          src={`https://www.tiktok.com/player/v1/${id}?autoplay=0`}
          className="mx-auto aspect-[9/16] w-full max-w-[320px] border bg-black"
          loading="lazy"
          referrerPolicy="strict-origin"
          allow="fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" className="btn-quiet gap-2" onClick={() => setShow(true)}>
          <Play size={16} aria-hidden /> Load TikTok video
        </button>
      )}
    </div>
  );
}
