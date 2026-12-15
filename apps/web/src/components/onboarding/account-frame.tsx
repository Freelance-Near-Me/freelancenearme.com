import Image from "next/image";
import Link from "next/link";
import "./account.css";

export function AccountFrame({
  title,
  lead,
  image,
  children,
  authStep,
}: {
  title: string;
  lead: string;
  image: number;
  children: React.ReactNode;
  authStep?: "entry" | "follow-up";
}) {
  return (
    <div className="account-frame">
      <div className="account-main" data-auth-step={authStep}>
        <Link className="account-back" href="/">
          ← Back to home
        </Link>
        {authStep !== "follow-up" && <>
          <h1>{title}</h1>
          <p className="account-lead">{lead}</p>
        </>}
        {children}
      </div>
      <aside className="account-photo">
        <Image src={`/planner/${image}.webp`} fill unoptimized alt="" sizes="45vw" priority />
        <Link className="account-discover" href="/search">Explore the marketplace <span aria-hidden>↗</span></Link>
      </aside>
    </div>
  );
}

export const clerkAppearance = {
  variables: {
    colorPrimary: "#101010",
    colorBackground: "#fcfbf7",
    borderRadius: "4px",
    fontFamily: "Arial, sans-serif",
  },
  layout: { socialButtonsVariant: "blockButton" as const },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none",
    socialButtonsBlockButton: "min-h-12 border border-black",
    formFieldInput: "min-h-12 text-base",
    card: "px-0 py-3 shadow-none",
    footer: "bg-transparent",
    formButtonPrimary: "bg-[#efff00] text-black hover:bg-black hover:text-white",
  },
};
