import { Activity, ArrowUpRight, Binoculars, Compass, Leaf, MapPinned, ShieldCheck, Trees } from "lucide-react";

const capabilities = [
  { icon: MapPinned, title: "Protected area operations", description: "A shared operational picture for conservation landscapes, boundaries, and field teams." },
  { icon: Binoculars, title: "Species intelligence", description: "Build a trusted foundation for species catalogues and structured observation records." },
  { icon: Activity, title: "Habitat monitoring", description: "Bring ecological monitoring programmes and field evidence into a consistent workflow." },
  { icon: ShieldCheck, title: "Ranger coordination", description: "A future workspace for accountable field assignments, patrols, and incident follow-up." }
];

export default function App() {
  return <main className="shell">
    <nav className="nav"><a className="brand" href="#"><span className="brand-mark"><Leaf size={19}/></span> WildlifeOS</a><span className="nav-label">CONSERVATION INTELLIGENCE</span><span className="status"><i/> FOUNDATION</span></nav>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><Trees size={15}/> A clearer view of conservation</div>
        <h1>Protect what<br/><em>cannot speak.</em></h1>
        <p className="lead">A connected operational foundation for wildlife conservation, biodiversity research, and protected-area teams.</p>
        <div className="hero-actions"><a className="primary" href="#capabilities">Explore the platform <ArrowUpRight size={17}/></a><span className="quiet"><Compass size={16}/> Built for the field</span></div>
      </div>
      <div className="hero-art" aria-label="Abstract forest canopy illustration"><div className="sun"/><div className="ridge ridge-back"/><div className="ridge ridge-front"/><div className="art-caption"><span>01 / FIELD SYSTEMS</span><strong>One landscape. Shared understanding.</strong></div></div>
    </section>
    <section className="intro" id="capabilities"><div><span className="eyebrow">THE PLATFORM</span><h2>Conservation work,<br/>connected by design.</h2></div><p>WildlifeOS is being developed in milestones. This foundation establishes the application architecture, API reliability, and engineering workflow before domain operations are introduced.</p></section>
    <section className="capabilities">{capabilities.map(({icon: Icon,title,description},i)=><article className="capability" key={title}><div className="cap-top"><span>0{i+1}</span><Icon size={21}/></div><h3>{title}</h3><p>{description}</p></article>)}</section>
    <footer><span>WILDLIFEOS · MILESTONE 01</span><span><ShieldCheck size={14}/> Foundation in progress</span></footer>
  </main>;
}
