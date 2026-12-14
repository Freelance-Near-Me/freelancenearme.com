"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { completeOnboarding } from "@/actions/onboarding";

export function SetupForm({
  initialRole,
  intent,
  startAtDetails,
  name,
  skills,
}: {
  initialRole: "client" | "talent";
  intent: string;
  startAtDetails?: boolean;
  name: { first: string; last: string; username: string };
  skills: { id: string; name: string }[];
}) {
  const [role, setRole] = useState(initialRole);
  const [step, setStep] = useState(startAtDetails ? 2 : 1);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step === 2) stepHeading.current?.focus();
  }, [step]);
  const [first, setFirst] = useState(name.first);
  const [last, setLast] = useState(name.last);
  const [username, setUsername] = useState(name.username);
  const [headline, setHeadline] = useState("");
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [state, action, pending] = useActionState(completeOnboarding, { error: "" });
  const options = skills
    .filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 12);
  const chosen = selected
    .map((id) => skills.find((skill) => skill.id === id))
    .filter((skill) => skill !== undefined);

  const roleOptions = [
    { value: "client" as const, title: "Hire someone", body: "Shape a task and share a brief." },
    { value: "talent" as const, title: "Find work", body: "Show your skills and explore projects." },
  ];

  return (
    <>
      <ol className="setup-progress" aria-label="Setup progress">
        <li aria-current={step === 1 ? "step" : undefined}>1. Choose a workspace</li>
        <li aria-current={step === 2 ? "step" : undefined}>2. Set up your profile</li>
      </ol>
      {step === 1 ? (
        <div>
          <fieldset>
            <legend className="font-bold">What brings you here?</legend>
            <div className="intent-options">
              {roleOptions.map(({ value, title, body }) => (
                <label key={value}>
                  <input
                    className="sr-only"
                    type="radio"
                    name="workspace"
                    checked={role === value}
                    onChange={() => setRole(value)}
                  />
                  <strong>{title}</strong>
                  <small>{body}</small>
                </label>
              ))}
            </div>
          </fieldset>
          <button className="btn-ochre setup-button" onClick={() => setStep(2)}>
            Continue <ArrowRight size={19} aria-hidden />
          </button>
        </div>
      ) : (
        <form action={action} className="setup-form">
          <input type="hidden" name="role" value={role} />
          <input type="hidden" name="intent" value={intent} />
          <h2 ref={stepHeading} tabIndex={-1}>
            {role === "client" ? "Your client profile" : "Your freelancer profile"}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="setup-field">
              First name
              <input
                autoComplete="given-name"
                name="firstName"
                maxLength={50}
                required
                value={first}
                onChange={(e) => setFirst(e.target.value)}
              />
            </label>
            <label className="setup-field">
              Last name
              <input
                autoComplete="family-name"
                name="lastName"
                maxLength={50}
                required
                value={last}
                onChange={(e) => setLast(e.target.value)}
              />
            </label>
          </div>
          <label className="setup-field">
            Username
            <input
              name="username"
              value={username}
              minLength={4}
              maxLength={30}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          {role === "talent" && (
            <>
              <label className="setup-field">
                What do you do?{" "}
                <input
                  name="headline"
                  value={headline}
                  maxLength={120}
                  placeholder="e.g. Video editor for independent brands"
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </label>
              <label className="setup-field">
                City (optional)
                <input
                  name="city"
                  value={city}
                  maxLength={100}
                  autoComplete="address-level2"
                  placeholder="e.g. Manchester"
                  onChange={(e) => setCity(e.target.value)}
                />
              </label>
              {skills.length > 0 && (
                <fieldset>
                  <legend className="font-bold">
                    Skills <span className="text-sm font-normal">· {selected.length} of 5</span>
                  </legend>
                  <label className="setup-field mt-2">
                    <span className="sr-only">Search skills</span>
                    <input
                      type="search"
                      placeholder="Search editing, automation, design…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <div className="setup-chips">
                    {options.map((s) => (
                      <button
                        type="button"
                        key={s.id}
                        aria-pressed={selected.includes(s.id)}
                        disabled={selected.length >= 5 && !selected.includes(s.id)}
                        className="disabled:opacity-40"
                        onClick={() =>
                          setSelected((ids) =>
                            ids.includes(s.id) ? ids.filter((id) => id !== s.id) : [...ids, s.id],
                          )
                        }
                      >
                        {s.name}
                      </button>
                    ))}
                    {!options.length && <p>No skills match your search.</p>}
                  </div>
                  {selected.map((id) => (
                    <input key={id} type="hidden" name="skills" value={id} />
                  ))}
                </fieldset>
              )}
              <div className="setup-preview">
                <span>Profile preview · @{username.trim().toLowerCase()}</span>
                <strong>{[first.trim(), last.trim()].filter(Boolean).join(" ") || "Your name"}</strong>
                <p>
                  {headline.trim() || "Your headline"}
                  {city.trim() ? ` · ${city.trim()}` : ""}
                </p>
                <ul className="setup-chips">
                  {chosen.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        className="!border-0 !p-0"
                        aria-label={`Remove ${s.name}`}
                        onClick={() => setSelected((ids) => ids.filter((id) => id !== s.id))}
                      >
                        {s.name} ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
          {state.error && (
            <p role="alert" className="border-l-4 border-red-700 bg-red-50 p-3">
              {state.error}
            </p>
          )}
          <button disabled={pending} className="btn-ochre setup-button">
            {pending
              ? "Saving…"
              : role === "client" && intent === "post"
                ? "Review your project"
                : "Open my workspace"}{" "}
            <ArrowRight size={19} aria-hidden />
          </button>
          <button
            type="button"
            disabled={pending}
            className="justify-self-start text-sm underline underline-offset-4"
            onClick={() => setStep(1)}
          >
            Change workspace
          </button>
        </form>
      )}
    </>
  );
}
