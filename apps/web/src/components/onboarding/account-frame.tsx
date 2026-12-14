import Image from "next/image";
import Link from "next/link";
import "./account.css";

export function AccountFrame({
  title,
  lead,
  image,
  children,
}: {
  title: string;
  lead: string;
  image: number;
  children: React.ReactNode;
}) {
  return (
    <div className="account-frame">
      <div className="account-main">
        <Link className="account-back" href="/">
          ← Freelance Near Me
        </Link>
        <h1>{title}</h1>
        <p className="account-lead">{lead}</p>
        {children}
      </div>
      <aside className="account-photo">
        <Image src={`/planner/${image}.webp`} fill unoptimized alt="" sizes="45vw" priority />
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
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none border border-black",
    footer: "bg-transparent",
    formButtonPrimary: "bg-[#efff00] text-black hover:bg-black hover:text-white",
  },
};
