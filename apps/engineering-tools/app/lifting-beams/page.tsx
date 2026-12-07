import Link from "next/link";
import { LiftingBeamTool } from "../LiftingBeamTool";

export const metadata = {
  title: "Lifting Beams | Engineering Tools",
  description: "Bridge lifting beam actions, deflection and load envelopes. Preliminary member analysis with explicit design assumptions.",
};

export default function LiftingBeamsPage() {
  return <main className="app-shell" style={{ display: "block" }}>
    <section className="workspace" style={{ marginLeft: 0, width: "100%" }}>
      <nav className="dashboard-return" aria-label="Dashboard navigation"><Link href="/">← Back to Dashboard</Link></nav>
      <header className="hub-header"><span>Lifting Beams</span></header>
      <LiftingBeamTool />
    </section>
  </main>;
}
