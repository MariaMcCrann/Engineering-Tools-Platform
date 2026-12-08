"use client";

import { useEffect, useRef, useState } from "react";
import { DesignReviewTool } from "./DesignReviewTool";
import { DesignChecklistTool } from "./DesignChecklistTool";
import { ChannelFlowTool, ProposalTool, StageStorageTool } from "./EngineeringTools";
import { OverlandFlowTool } from "./OverlandFlowTool";
import { RisingMainTool } from "./RisingMainTool";
import { GsdmPmpTool } from "./GsdmPmpTool";
import { RationalMethodTool } from "./RationalMethodTool";
import { SpillwayTool } from "./SpillwayTool";
import { CulvertTool } from "./CulvertTool";
import { BlindingSlabTool } from "./BlindingSlabTool";
import { BankSeatTool } from "./BankSeatTool";
import { AbutmentStability } from "./AbutmentStability";
import { openToolEvent } from "./bank-seat-transfer";
import { LiftingBeamTool } from "./LiftingBeamTool";
import { LiftingLugTool } from "./LiftingLugTool";
import { HeadlossTool } from "./HeadlossTool";
import { PipeSizingTool, PipelineHglTool } from "./pipeline-tools";
import { RockProtectionTool } from "./RockProtectionTool";
import { HeadwallStructuralTool, BaseSlabStructuralTool } from "./StructuralConcreteTools";
import { RorbMedianFlowTool } from "./RorbMedianFlowTool";
import { BroadCrestedWeirTool } from "./BroadCrestedWeirTool";
import { DrownedSluiceGateTool } from "./DrownedSluiceGateTool";
import { ThrustAtBendsTool } from "./ThrustAtBendsTool";
import { BuriedFlexiblePipeTool } from "./BuriedFlexiblePipeTool";
import { VNotchWeirTool } from "./VNotchWeirTool";
import { PitSurgeTool } from "./PitSurgeTool";
import { PumpDutyPointTool } from "./PumpDutyPointTool";
import { CantileverWallTool } from "./CantileverWallTool";
import { SedimentPondTool } from "./SedimentPondTool";
import { RegulatorDesignTool } from "./RegulatorDesignTool";
import { PipelinePumpSizingTool } from "./PipelinePumpSizingTool";
import { EngineeringDashboard, DashboardCategory, DashboardTool, HANDBOOK_ITEMS } from "./EngineeringDashboard";
import { SavedProjectsPanel, SaveProjectControl, CalculationTemplatesPanel, SavedProject, SavedInput, loadSavedProjects, persistSavedProjects } from "./WorkspacePanels";

import { captureProjectInputs, restoreProjectInputs } from "./project-inputs";

type ViewKey = "blinding-slab" | "abutment-foundations" | "bank-seat" | "lifting-beams" | "lifting-lugs" | "design-review" | "design-checklist" | "tools" | "saved-projects" | "templates" | "rorb" | "rational" | "channel" | "storage" | "overland" | "rising" | "gsdm" | "spillway" | "culvert" | "headloss" | "pipe-sizing" | "pipeline-hgl" | "rock-protection" | "headwall-concrete" | "base-slab-concrete" | "broad-crested-weir" | "drowned-sluice-gate" | "thrust-at-bends" | "buried-flexible-pipe" | "v-notch-weir" | "pit-surge" | "pump-duty-point" | "cantilever-wall" | "sediment-pond" | "regulator-design" | "pipeline-pump-sizing" | "proposal" | "site-intelligence";
type ToolEntry = DashboardTool & { view: Exclude<ViewKey, "tools" | "saved-projects" | "templates"> };

const TOOL_CATEGORIES: DashboardCategory[] = [
  { key: "hydrology", label: "Hydrology & Catchments", description: "Rainfall, catchment analysis, runoff and flood estimation.", icon: "💧", tools: [
    { view: "rational", icon: "RM", label: "Rational Method Runoff", desc: "Calculate peak runoff using site-specific BoM IFD rainfall intensities." },
    { view: "rorb", icon: "MF", label: "RORB Median Flow", desc: "Process temporal-pattern ensembles and identify critical flows." },
    { view: "gsdm", icon: "GP", label: "GSDM PMP", desc: "Short-duration PMP estimates and RORB rainfall inputs." },
  ]},
  { key: "hydraulics", label: "Hydraulics", description: "Channels, culverts, pipes, overland flow and scour.", icon: "≋", tools: [
    { view: "channel", icon: "CF", label: "Channel Flow", desc: "Trapezoidal channel flow calculations." },
    { view: "overland", icon: "OF", label: "Overland Flow", desc: "Road cross-section capacity and Manning flow checks." },
    { view: "culvert", icon: "CV", label: "Culvert", desc: "Culvert capacity, depth, velocity and headwater checks." },
    { view: "headloss", icon: "HL", label: "Pipe Headloss", desc: "Colebrook–White friction, minor losses and HGL checks." },
    { view: "pipe-sizing", icon: "PS", label: "Pipe Sizing", desc: "Compare workbook pipe sizes against velocity and allowable headloss." },
    { view: "pipeline-hgl", icon: "HG", label: "Pipeline HGL", desc: "Multi-reach headloss and running hydraulic grade line." },
    { view: "rock-protection", icon: "RP", label: "Rock Protection / Riprap", desc: "Preliminary D50 and culvert outlet apron sizing using Austroads Guide to Road Design Part 5B." },
    { view: "rising", icon: "RM", label: "Rising Main", desc: "Pipe losses, surge pressure, thrust blocks and pump-sump cycling." },
    { view: "spillway", icon: "SP", label: "Spillway", desc: "Weir flow, chute hydraulics and stilling-basin checks." },
    { view: "broad-crested-weir", icon: "BW", label: "Broad Crested Weir", desc: "Open channel discharge via a broad crested weir, per AS3778.4.2." },
    { view: "drowned-sluice-gate", icon: "SG", label: "Drowned Sluice Gate", desc: "Discharge rate through a drowned sluice gate for free flow." },
    { view: "thrust-at-bends", icon: "TB", label: "Thrust at Bends", desc: "Momentum and pressure thrust for anchorage design at pipeline bends." },
    { view: "v-notch-weir", icon: "VN", label: "V-Notch Weir", desc: "Discharge over a 90° V-notch thin plate weir — AS3778.4.1 and Ackers & White." },
    { view: "pit-surge", icon: "PG", label: "Pit Surge", desc: "Transient pit water level and siphon outflow response to pump inflow." },
    { view: "pump-duty-point", icon: "DP", label: "Pump Duty Point", desc: "Rising main system curves intersected with a pump curve — duty point, power and NPSHA." },
    { view: "regulator-design", icon: "RG", label: "Regulator Design", desc: "FlumeGate flow capacity, precast structure geometry and seepage checks for a channel regulator." },
    { view: "pipeline-pump-sizing", icon: "PP", label: "Pipeline and Pump Sizing", desc: "Colebrook–White system curve across up to 8 pipe sections, intersected with up to 3 pump candidates — duty points, NPSHa and motor sizing." },
  ]},
  { key: "structures", label: "Structures", description: "Concrete headwalls, slabs and structural checks.", icon: "▥", tools: [
    { view: "lifting-beams", icon: "LB", label: "Lifting Beams", desc: "Bridge lifting beam actions, deflection, sling forces and directly calculated load envelopes. Preliminary member checks.", badge: "New" },
    { view: "lifting-lugs", icon: "LL", label: "Lifting Lugs", desc: "Top and bottom lifting beam lugs to AS 4100 with AS 4991 factors: plate, pin or shackle, welds, bolted base plate, local and overall beam checks.", badge: "New" },
    { view: "blinding-slab", icon: "BL", label: "Blinding Slab", desc: "Size blinding concrete for footing load spread and soil bearing." },
    { view: "abutment-foundations", icon: "AF", label: "Abutment and Foundations", desc: "Check abutment stability, spread footing contact and pile axial demands." },
    { view: "bank-seat", icon: "BS", label: "Bridge Bank Seat", desc: "Calculate deck and moving traffic reactions and check local bearing demand." },
    { view: "headwall-concrete", icon: "HW", label: "Headwall Concrete", desc: "AS 3600 headwall bending, minimum steel and shear screening checks." },
    { view: "base-slab-concrete", icon: "BS", label: "Base Slab Concrete", desc: "AS 3600 reinforced base-slab design checks from the supplied workbook." },
    { view: "buried-flexible-pipe", icon: "FP", label: "Buried Flexible Pipe", desc: "AS2566.1 deflection, strength and buckling checks for buried flexible pipe." },
    { view: "cantilever-wall", icon: "CW", label: "Cantilever Wall", desc: "AS3600 design of a free-standing cantilever retaining wall." },
  ]},
  { key: "storage", label: "Storage & Dams", description: "Stage-storage, detention and dam-related calculations.", icon: "▤", tools: [
    { view: "storage", icon: "SS", label: "Stage Storage", desc: "Stage-storage calculations and outputs." },
    { view: "sediment-pond", icon: "SB", label: "Sediment Basin Sizing", desc: "Fair & Geyer removal efficiency, basin stage-storage, cleanout and dewatering." },
  ]},
  { key: "site-gis", label: "Site & GIS", description: "Site intelligence, planning overlays, cadastre and mapping.", icon: "⌖", tools: [
    { view: "site-intelligence", icon: "GIS", label: "Project Site Intelligence", desc: "Screen a Victorian site against planning, cadastral and waterway open data.", externalUrl: "https://siteintelligence.floodriskadvisory.com.au" },
  ]},
  { key: "design-docs", label: "Design & Documentation", description: "Proposal, design checking, reporting and templates.", icon: "▤", tools: [
    { view: "proposal", icon: "PT", label: "Proposal Tool", desc: "Prepare consistent consultancy proposals.", disabled: true },
    { view: "design-checklist", icon: "DC", label: "Design Checklist", desc: "Culvert, drawings and VicTrack design procedure checklists with designer/reviewer comments and Excel export.", badge: "New" },
  ]},
  { key: "utilities", label: "Utilities & Converters", description: "Small calculators, conversions and engineering helpers.", icon: "▦", tools: [] },
  { key: "project-management", label: "Project Management", description: "Design reviews, close-out, cost, planning and delivery support.", icon: "⚙", tools: [
    { view: "design-review", icon: "DR", label: "Design Review & Close-out", desc: "Discipline checklists, designer responses, review history and close-out reports.", badge: "New" },
  ]},
  { key: "ai-automation", label: "AI & Automation", description: "AI-assisted engineering and workflow automation.", icon: "✦", tools: [] },
];

export default function Home() {
  const [view, setView] = useState<ViewKey>("tools");
  const [showHandbook, setShowHandbook] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [dashboardKey, setDashboardKey] = useState(0);
  const [activeProject, setActiveProject] = useState<SavedProject | null>(null);
  const [projectRevision, setProjectRevision] = useState(0);
  const toolRoot = useRef<HTMLDivElement>(null);
  const goHome = () => { setActiveProject(null); setView("tools"); setDashboardKey((k) => k + 1); };

  useEffect(() => {
    const sync = () => {
      const projects = loadSavedProjects();
      try {
        const local = JSON.parse(localStorage.getItem("lugtool.projects.v1") || "[]");
        const seen = new Set(JSON.parse(localStorage.getItem("lugtool.dashboard.migrated.v1") || "[]"));
        for (const p of local) {
          if (!p.id || !p.data?.ld || !p.data?.beam || !p.data?.lugs || seen.has(p.id)) continue;
          const id = "lug-" + p.id;
          if (!projects.some(x => x.id === id)) projects.push({id, name:p.name, toolView:"lifting-lugs", toolLabel:"Lifting Lugs", savedAt:Date.parse(p.saved)||Date.now(), inputs:[{index:0,tag:"TEXTAREA",type:"textarea",key:"lug-state-v1",value:JSON.stringify(p.data)}]});
          seen.add(p.id);
        }
        persistSavedProjects(projects);
        localStorage.setItem("lugtool.dashboard.migrated.v1",JSON.stringify([...seen]));
      } catch { /* retain original local snapshots if migration fails */ }
      setSavedProjects(projects);
    };
    sync();
    window.addEventListener("focus",sync);
    window.addEventListener("storage",sync);
    return () => {window.removeEventListener("focus",sync);window.removeEventListener("storage",sync);};
  }, []);
  useEffect(() => {
    // Bridge tools ask to switch between Bank Seat and Abutment and Foundations without leaving the dashboard.
    const open = (event: Event) => {
      const target = (event as CustomEvent<string>).detail;
      if (target !== "bank-seat" && target !== "abutment-foundations") return;
      event.preventDefault();
      setActiveProject(null);
      setView(target);
    };
    window.addEventListener(openToolEvent, open);
    return () => window.removeEventListener(openToolEvent, open);
  }, []);

  const saveProject = (project: SavedProject) => {
    let inputs = toolRoot.current ? captureProjectInputs(toolRoot.current) : [];
    if(project.toolView==="lifting-beams"){
      const raw=localStorage.getItem("lifting-beam-v1");
      try { const data=JSON.parse(raw||"null"); if(!Array.isArray(data?.loads)||data.loads.length>30)throw Error(); }
      catch {window.alert("Beam calculator is not ready. Wait for it to load before saving.");return;}
      inputs=[{index:0,tag:"TEXTAREA",type:"textarea",key:"beam-state-v1",value:raw!}];
    }
    if(project.toolView==="lifting-lugs"){
      const raw=localStorage.getItem("lugtool.v1");
      if(!raw){window.alert("Calculator is not ready. Wait for it to load before saving.");return;}
      inputs=[{index:0,tag:"TEXTAREA",type:"textarea",key:"lug-state-v1",value:raw}];
    }
    project = {...project,inputs};
    setActiveProject(project);
    setSavedProjects((prev) => {
      const next = [...prev.filter(p=>p.id!==project.id), project];
      persistSavedProjects(next);
      return next;
    });
  };
  useEffect(() => {
    if(!activeProject?.inputs?.length || !toolRoot.current || view!==activeProject.toolView || view==="lifting-lugs" || view==="lifting-beams")return;
    const restore=()=>{
      if (toolRoot.current) restoreProjectInputs(toolRoot.current, activeProject.inputs ?? []);
    };
    restore();
    const retry=window.setTimeout(restore,50);
    const finalRetry=window.setTimeout(restore,200);
    const conditionalRetry=window.setTimeout(restore,500);
    return()=>{window.clearTimeout(retry);window.clearTimeout(finalRetry);window.clearTimeout(conditionalRetry);};
  },[activeProject,projectRevision,view]);
  const deleteProject = (id: string) => {
    setSavedProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistSavedProjects(next);
      return next;
    });
  };

  const allTools = TOOL_CATEGORIES.flatMap((category) => category.tools) as ToolEntry[];
  const currentTool = allTools.find((tool) => tool.view === view);
  const openTool = (tool: DashboardTool) => { setActiveProject(null); if (tool.disabled) return; if (tool.externalUrl) { window.open(tool.externalUrl, "_blank", "noopener,noreferrer"); return; } setView(tool.view as ViewKey); };

  const toolHeader = (label: string, key: Exclude<ViewKey, "tools" | "saved-projects" | "templates">) => (
    <header className="hub-header"><span>{label}</span><SaveProjectControl toolView={key} toolLabel={label} onSave={saveProject} existing={activeProject?.toolView===key?activeProject:undefined} /></header>
  );

  const selectedTool = view === "saved-projects" ? <SavedProjectsPanel projects={savedProjects} onOpen={(project) => {if(project.toolView==="lifting-beams"){try{const raw=project.inputs?.find(x=>x.key==="beam-state-v1")?.value;const data=JSON.parse(raw||"null");if(!Array.isArray(data?.loads)||data.loads.length>30||!data.loads.every((l: {type:string;mass:number;width:number;center:number})=>l&&["udl","point"].includes(l.type)&&[l.mass,l.width,l.center].every(Number.isFinite)))throw Error();localStorage.setItem("lifting-beam-v1",raw!);}catch{window.alert("Invalid lifting beam project. Existing calculator inputs were not replaced.");return;}}if(project.toolView==="lifting-lugs"){try{const raw=project.inputs?.find(x=>x.key==="lug-state-v1")?.value;const data=JSON.parse(raw||"null");if(!data?.ld||!data?.beam||!data?.lugs?.top||!data?.lugs?.bot||!data?.proj)throw Error();localStorage.setItem("lugtool.v1",raw!);}catch{window.alert("Invalid lifting lug project. Existing calculator inputs were not replaced.");return;}}setActiveProject(project);setProjectRevision(v=>v+1);setView(project.toolView as ViewKey);}} onImport={(project) => {
      const next = [...savedProjects, project];
      persistSavedProjects(next);
      setSavedProjects(next);
    }} supportedTools={TOOL_CATEGORIES.flatMap(c=>c.tools).filter(t=>!t.disabled&&!t.externalUrl&&t.view!=="design-review").map(t=>t.view)} onDelete={deleteProject} onBack={() => setView("tools")}/>
    : view === "design-review" ? <DesignReviewTool/>
    : view === "design-checklist" ? <>{toolHeader("Design Checklist", "design-checklist")}<DesignChecklistTool/></>
    : view === "templates" ? <CalculationTemplatesPanel onOpen={(v) => setView(v as ViewKey)} onBack={() => setView("tools")}/>
    : view === "rorb" ? <>{toolHeader("RORB Median Flow", "rorb")}<RorbMedianFlowTool/></>
    : view === "rational" ? <>{toolHeader("Rational Method Runoff", "rational")}<RationalMethodTool/></>
    : view === "channel" ? <>{toolHeader("Channel Flow", "channel")}<ChannelFlowTool/></>
    : view === "storage" ? <>{toolHeader("Stage Storage", "storage")}<StageStorageTool/></>
    : view === "overland" ? <>{toolHeader("Overland Flow", "overland")}<OverlandFlowTool/></>
    : view === "headloss" ? <>{toolHeader("Pipe Headloss", "headloss")}<HeadlossTool/></>
    : view === "pipe-sizing" ? <>{toolHeader("Pipe Sizing", "pipe-sizing")}<PipeSizingTool/></>
    : view === "pipeline-hgl" ? <>{toolHeader("Pipeline HGL", "pipeline-hgl")}<PipelineHglTool/></>
    : view === "rock-protection" ? <>{toolHeader("Rock Protection / Riprap", "rock-protection")}<RockProtectionTool/></>
    : view === "lifting-beams" ? <>{toolHeader("Lifting Beams","lifting-beams")}<LiftingBeamTool/></>
    : view === "lifting-lugs" ? <>{toolHeader("Lifting Lugs","lifting-lugs")}<LiftingLugTool/></>
    : view === "blinding-slab" ? <>{toolHeader("Blinding Slab", "blinding-slab")}<BlindingSlabTool /></>
    : view === "abutment-foundations" ? <>{toolHeader("Abutment and Foundations", "abutment-foundations")}<AbutmentStability /></>
    : view === "bank-seat" ? <>{toolHeader("Bridge Bank Seat", "bank-seat")}<BankSeatTool/></>
    : view === "headwall-concrete" ? <>{toolHeader("Headwall Concrete", "headwall-concrete")}<HeadwallStructuralTool/></>
    : view === "base-slab-concrete" ? <>{toolHeader("Base Slab Concrete", "base-slab-concrete")}<BaseSlabStructuralTool/></>
    : view === "rising" ? <>{toolHeader("Rising Main", "rising")}<RisingMainTool/></>
    : view === "gsdm" ? <>{toolHeader("GSDM PMP", "gsdm")}<GsdmPmpTool/></>
    : view === "spillway" ? <>{toolHeader("Spillway", "spillway")}<SpillwayTool/></>
    : view === "culvert" ? <>{toolHeader("Culvert", "culvert")}<CulvertTool/></>
    : view === "broad-crested-weir" ? <>{toolHeader("Broad Crested Weir", "broad-crested-weir")}<BroadCrestedWeirTool/></>
    : view === "drowned-sluice-gate" ? <>{toolHeader("Drowned Sluice Gate", "drowned-sluice-gate")}<DrownedSluiceGateTool/></>
    : view === "thrust-at-bends" ? <>{toolHeader("Thrust at Bends", "thrust-at-bends")}<ThrustAtBendsTool/></>
    : view === "buried-flexible-pipe" ? <>{toolHeader("Buried Flexible Pipe", "buried-flexible-pipe")}<BuriedFlexiblePipeTool/></>
    : view === "v-notch-weir" ? <>{toolHeader("V-Notch Weir", "v-notch-weir")}<VNotchWeirTool/></>
    : view === "pit-surge" ? <>{toolHeader("Pit Surge", "pit-surge")}<PitSurgeTool/></>
    : view === "pump-duty-point" ? <>{toolHeader("Pump Duty Point", "pump-duty-point")}<PumpDutyPointTool/></>
    : view === "cantilever-wall" ? <>{toolHeader("Cantilever Wall", "cantilever-wall")}<CantileverWallTool/></>
    : view === "sediment-pond" ? <>{toolHeader("Sediment Basin Sizing", "sediment-pond")}<SedimentPondTool/></>
    : view === "regulator-design" ? <>{toolHeader("Regulator Design", "regulator-design")}<RegulatorDesignTool/></>
    : view === "pipeline-pump-sizing" ? <>{toolHeader("Pipeline and Pump Sizing", "pipeline-pump-sizing")}<PipelinePumpSizingTool/></>
    : view === "proposal" ? <>{toolHeader("Proposal Tool", "proposal")}<ProposalTool/></> : null;

  return <main className="app-shell">
    <aside className="sidebar dashboard-nav">
      <div className="brand"><img className="personal-mark" src="/brand-mark.svg" alt=""/><span className="brand-text"><strong>FLOOD RISK<br/>ADVISORY</strong><small>Engineering Tools</small></span></div>
      <nav className="tool-nav">
        <button className={view === "tools" ? "nav-selected" : ""} onClick={goHome}>⌂ &nbsp; Home</button>
        <button onClick={goHome}>▦ &nbsp; All Tools</button>
        <button onClick={goHome}>▦ &nbsp; Categories</button>
        <button onClick={goHome}>☆ &nbsp; Favourites</button>
        <button onClick={goHome}>◷ &nbsp; Recently Used</button>
        <div className="nav-divider"/>
        <button className={view === "saved-projects" ? "nav-selected" : ""} onClick={() => setView("saved-projects")}>▢ &nbsp; Saved Projects</button>
        <button className={view === "templates" ? "nav-selected" : ""} onClick={() => setView("templates")}>▤ &nbsp; Calculation Templates</button>
        <button onClick={() => setShowHandbook(true)}>▤ &nbsp; Source Documents</button>
        <div className="nav-divider"/>
        <button onClick={goHome}>? &nbsp; Help &amp; Support</button>
        {view !== "tools" && view !== "saved-projects" && view !== "templates" && <><div className="nav-divider"/><div className="nav-category-label">Current tool</div><button className="active-tool">{currentTool?.label ?? "Tool"}</button></>}
      </nav>
      <div className="version">ENGINEERING TOOLS<br/><strong>Growing toolkit</strong></div>
    </aside>
    <section className="workspace">{view === "tools" ? <EngineeringDashboard key={dashboardKey} categories={TOOL_CATEGORIES} onOpenTool={openTool} onOpenHandbook={() => setShowHandbook(true)} onOpenSaved={() => setView("saved-projects")} onOpenTemplates={() => setView("templates")}/> : <div key={`${view}-${projectRevision}`} ref={toolRoot}>{view !== "saved-projects" && view !== "templates" && <nav className="dashboard-return" aria-label="Dashboard navigation"><button type="button" onClick={goHome}>← Back to Dashboard</button></nav>}{selectedTool}</div>}</section>

    {showHandbook && <div className="dashboard-modal-backdrop" onClick={() => setShowHandbook(false)}><div className="dashboard-modal handbook-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setShowHandbook(false)}>×</button><p className="eyebrow">TECHNICAL BASIS & TRACEABILITY</p><h2>Engineering Handbook</h2><p className="modal-lead">A single place for the source documents, manuals, standards and engineering methods used by the tools.</p><div className="handbook-list">{HANDBOOK_ITEMS.map((item) => <div key={item.title}><span>▤</span><div><strong>{item.title}</strong><small>{item.detail}{item.size ? ` · PDF · ${item.size}` : ""}</small>{item.href && <div className="handbook-document-actions"><a href={item.href} target="_blank" rel="noopener noreferrer">Open PDF ↗</a><a href={item.href} download>↓ Download</a></div>}</div></div>)}</div><div className="handbook-note"><strong>Next step</strong><span>Each calculator can link directly to the references and assumptions that support its methodology.</span></div></div></div>}
  </main>;
}


