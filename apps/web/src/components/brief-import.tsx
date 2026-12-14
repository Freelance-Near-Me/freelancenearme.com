"use client";
import { useEffect, useState } from "react";
import { handoffKey } from "@/app/services";

export function BriefImport() {
  const [available, setAvailable] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try {
      setAvailable(!!sessionStorage.getItem(handoffKey));
    } catch {
      /* Manual entry remains available. */
    }
  }, []);
  if (!available) return notice ? <p role="status">{notice}</p> : null;
  return (
    <div className="border-l-4 border-black bg-ochre-100 p-5">
      <p className="mb-3">
        You have a brief in this tab. Review it before posting. Enter the listing budget separately in US
        dollars.
      </p>
      <button
        type="button"
        className="btn-ink"
        onClick={(e) => {
          const form = e.currentTarget.form;
          const title = form?.elements.namedItem("title");
          const body = form?.elements.namedItem("description");
          if (!(title instanceof HTMLInputElement && body instanceof HTMLTextAreaElement)) return;
          if ((title.value || body.value) && !confirm("Replace your current title and description?"))
            return;
          try {
            const draft = JSON.parse(sessionStorage.getItem(handoffKey) || "null");
            if (
              !(draft?.expires > Date.now()) ||
              typeof draft.description !== "string" ||
              typeof draft.text !== "string"
            )
              throw Error();
            title.value = draft.text.replace(/\s+/g, " ").slice(0, 180);
            body.value = draft.description;
            title.focus();
            setNotice("Brief imported. Check the title, currency and details before publishing.");
          } catch {
            setNotice("Brief expired. Paste your copy or start again.");
          }
          sessionStorage.removeItem(handoffKey);
          setAvailable(false);
        }}
      >
        Import brief
      </button>
      <button
        type="button"
        className="ml-4 underline"
        onClick={() => {
          sessionStorage.removeItem(handoffKey);
          setAvailable(false);
        }}
      >
        Discard
      </button>
    </div>
  );
}
