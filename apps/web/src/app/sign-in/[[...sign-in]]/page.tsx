import Image from "next/image";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { SetupNotice } from "@/components/setup-notice";
import { isClerkConfigured } from "@/lib/env";

export default function SignInPage() {
  if (!isClerkConfigured()) {
    return (
      <SetupNotice title="Accounts are unavailable here">
        <p>You can still plan a task, save a brief on this device or explore services.</p>
      </SetupNotice>
    );
  }

  return (
    <div className="account-entry">
      <header>
        <Image src={"/planner/0.webp"} fill sizes="(max-width: 760px) 100vw, 48vw" priority alt="" unoptimized />
        <div>
          <span>Your workspace</span>
          <h1>Welcome back.</h1>
          <p>Catch up on messages, proposals and work in progress.</p>
        </div>
      </header>
      <div className="account-form">
        <SignIn />
      </div>
    </div>
  );
}
