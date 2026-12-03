import Link from "next/link";
import { LiftingLugTool } from "../LiftingLugTool";

export const metadata = {
  title: "Lifting Lugs | Engineering Tools",
  description: "Lifting beam lug design to AS 4100 with AS 4991 load factors: lug plate, pin or shackle, welds, bolted base plate, local beam and overall beam checks.",
};

export default function LiftingLugsPage() {
  return <main className="app-shell" style={{ display: "block" }}>
    <section className="workspace" style={{ marginLeft: 0, width: "100%" }}>
      <header className="hub-header"><span>Lifting Lugs</span><Link href="/">All engineering tools</Link></header>
      <LiftingLugTool />
    </section>
  </main>;
}
