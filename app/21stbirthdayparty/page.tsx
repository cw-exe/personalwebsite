import type { Metadata } from "next";
import { Jersey_15 } from "next/font/google";
import { PartyApp } from "./party-world";

const pixel = Jersey_15({ subsets: ["latin"], weight: "400", display: "swap" });

/* Hidden from search engines because it shows guests' names. */
export const metadata: Metadata = {
  title: "Chin Wei's 21st Birthday Party",
  description: "Hang out at the mamak with everyone who's coming.",
  robots: { index: false, follow: false },
};

export default function PartyPage() {
  return (
    <div className={pixel.className}>
      <PartyApp />
    </div>
  );
}
