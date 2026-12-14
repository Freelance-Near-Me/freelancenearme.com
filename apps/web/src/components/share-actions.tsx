"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareActions({
  title,
  url,
  content,
}: {
  title: string;
  url?: string;
  content?: string;
}) {
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  const data = { title, ...(url ? { url } : { text: content }) };

  async function copy() {
    try {
      await navigator.clipboard.writeText(url ?? content ?? "");
      setStatus(url ? "Profile link copied." : "Brief copied.");
    } catch {
      setManual(true);
      setStatus("Select the text and copy it.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn-quiet gap-2"
        onClick={async () => {
          if (!navigator.share) return copy();
          try {
            await navigator.share(data);
          } catch (e) {
            if (!(e instanceof Error) || e.name !== "AbortError") await copy();
          }
        }}
      >
        <Share2 size={16} aria-hidden />
        {url ? "Share profile" : "Share brief"}
      </button>
      {url && (
        <>
          <button type="button" className="text-sm underline" onClick={copy}>
            Copy link
          </button>
          <a
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm underline"
            href={`https://wa.me/?text=${encodeURIComponent(url)}`}
          >
            WhatsApp
          </a>
          <a
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm underline"
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          >
            LinkedIn
          </a>
        </>
      )}
      {manual && (
        <textarea
          className="w-full border p-2"
          aria-label="Copy manually"
          readOnly
          value={url ?? content}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
      {status && (
        <p role="status" className="w-full text-sm">
          {status}
        </p>
      )}
    </div>
  );
}
