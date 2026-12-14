"use client";

import { useClerk } from "@clerk/nextjs";

export function SecurityButton() {
  const { openUserProfile, loaded } = useClerk();
  return (
    <button type="button" disabled={!loaded} onClick={() => openUserProfile()}>
      Login &amp; security
    </button>
  );
}
