"use client";

import { useActionState, useState } from "react";
import { changeUsername } from "@/actions/username";

export function UsernameForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(changeUsername, { error: "" });
  const [value, setValue] = useState(username);
  return (
    <form action={action} className="mb-8 grid gap-3 border border-bone-200 bg-white p-5">
      <label className="font-bold" htmlFor="public-username">
        Username
      </label>
      <input
        className="border px-3 py-2"
        id="public-username"
        name="username"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="your-name"
        required
        minLength={4}
        maxLength={30}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
      />
      <p className="text-sm text-ink-600">
        Changing your username changes your profile address. Links copied from Share profile still work.
      </p>
      <button className="btn-ink justify-self-start" disabled={pending || value === username}>
        {pending ? "Saving…" : "Change username"}
      </button>
      {state.error ? (
        <p role="alert">{state.error}</p>
      ) : (
        state.username && <p role="status">Username updated to @{state.username}.</p>
      )}
    </form>
  );
}
