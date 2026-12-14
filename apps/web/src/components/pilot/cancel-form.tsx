"use client";

import { useActionState } from "react";
import type { PilotActionState } from "@/lib/pilot/action-state";

export function CancelRequestForm({
  action,
  initialState,
  requestId,
}: {
  action: (state: PilotActionState, formData: FormData) => Promise<PilotActionState>;
  initialState: PilotActionState;
  requestId: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  return (
    <form action={formAction} className="mt-10 grid max-w-xl gap-3 rounded-2xl border border-bone-200 p-4">
      <h2 className="font-serif text-2xl text-ink-900">Cancel</h2>
      <input type="hidden" name="requestId" value={requestId} />
      <label className="flex items-start gap-3 text-sm text-ink-900">
        <input type="checkbox" name="confirmCancel" className="mt-1" />
        <span>Cancel this request. Photographers will not be asked to quote it.</span>
      </label>
      <button type="submit" className="btn-quiet w-fit" disabled={pending}>
        Cancel request
      </button>
      {state.message ? (
        <p role="status" className="text-sm text-ink-700">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
