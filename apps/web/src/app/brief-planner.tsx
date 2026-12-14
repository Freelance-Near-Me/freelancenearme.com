"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { data, plan, formatBrief } from "./services";

type Draft = { id: string; project: ReturnType<typeof plan> };
type Offer = { href: string; cityName: string | null } | null;
const storageKey = "fnm-projects-v1";
const read = (): Draft[] => JSON.parse(localStorage.getItem(storageKey) || "[]");
const photos = ["Camera operator filming a live show", "Printed brand samples", "Developer at work", "DJ at a mixing desk"];
const slides = [1, 2, 3];

export default function BriefPlanner({ pilot }: { pilot: Offer }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState("Project details");
  const [slide, setSlide] = useState(0);
  const [idea, setIdea] = useState("");
  const [more, setMore] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draft, setDraft] = useState<Draft>({ id: "", project: plan("") });
  const [message, setMessage] = useState("");
  const p = draft.project;
  const output = formatBrief(p);

  function open(title: string) {
    setView(title);
    setMessage("");
    if (!modal.current?.open) modal.current?.showModal();
    modal.current?.scrollTo(0, 0);
  }
  function start(index?: number) {
    const text = index === undefined ? idea.trim() : data[index][2];
    setDraft({ id: crypto.randomUUID(), project: plan(text, index) });
    open("Project details");
  }
  function update(fields: Partial<typeof p>) {
    setDraft({ ...draft, project: { ...p, ...fields } });
  }
  function store(item: Draft, remove = false) {
    try {
      const rest = read().filter(d => d.id !== item.id);
      const next = remove ? rest : [item, ...rest];
      localStorage.setItem(storageKey, JSON.stringify(next));
      setDrafts(next);
      setMessage(remove ? "Deleted." : "Saved on this device.");
    } catch { setMessage("Browser storage unavailable. Download a copy instead."); }
  }
  function field(label: string, key: "place" | "timing" | "budget", placeholder: string) {
    return <label>{label}<input value={p[key]} placeholder={placeholder}
      onChange={e => update({ [key]: e.target.value })} /></label>;
  }

  return <div className="fnm">
    <section className="hero">
      <article>
        <div className="row"><small>Project planner</small>
          <button onClick={() => {
            open("My briefs");
            try { setDrafts(read()); } catch { setMessage("Browser storage unavailable."); }
          }}>My briefs ↗</button>
        </div>
        <h1>Find someone<br/>brilliant.<br/>Near you.</h1>
        <p>Describe your project. Get a clear brief you can send to local freelancers for quotes.</p>
        <form onSubmit={e => { e.preventDefault(); start(); }}>
          <textarea aria-label="Describe your project" rows={3} value={idea}
            onChange={e => setIdea(e.target.value)} placeholder="I need a videographer for a live show in Manchester next Friday…"/>
          <button className="cta">Build my free brief <span>↗</span></button>
        </form>
        <em>No account needed. Save drafts on this device.</em>
      </article>
      <figure>
        <Image src={`/planner/${slide}.webp`} alt={photos[slide]} width={620} height={620} unoptimized loading="eager"/>
        <figcaption className="cap"><span aria-live="polite">0{slide+1} / 04　{data[slide][0]}</span>
          <div><button aria-label="Previous service" onClick={() => setSlide((slide+3)%4)}>←</button>
          <button aria-label="Next service" onClick={() => setSlide((slide+1)%4)}>→</button></div>
        </figcaption>
      </figure>
    </section>
    <div className="bar"><h2>Start with an example</h2>
      <button aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Show less ↑" : "All services ↓"}</button>
    </div>
    {more ? <div className="list">{data.map(([name], i) =>
      <button key={name} onClick={() => start(i)}>{name} <b>↗</b></button>)}</div> :
      <div className="examples">{slides.map(i =>
        <button key={i} onClick={() => start(i)}>
          <Image src={`/planner/${i}.webp`} alt="" width={620} height={620} unoptimized/>
          {data[i][0]} <b>↗</b>
        </button>)}</div>}
    <div className="links">
      <Link href="/talents">Browse freelancers ↗</Link>
      {pilot && <Link href={pilot.href}>Event photography {pilot.cityName && "in " + pilot.cityName} ↗</Link>}
      <Link href="/sign-up?role=talent">Join as a freelancer ↗</Link>
    </div>
    <dialog ref={modal} aria-labelledby="brief-title">
      <div className="bar"><h2 id="brief-title">{view}</h2>
        <button className="close" aria-label="Close" onClick={() => modal.current?.close()}>×</button></div>
      {view === "My briefs" ? <>
        {!drafts.length && <p>No drafts saved on this device yet.</p>}
        {drafts.map(d => <div className="bar" key={d.id}>
          <button onClick={() => { setDraft(d); open("Project details"); }}>{d.project.text.slice(0,65)}</button>
          <button onClick={() => { if (confirm("Delete this draft?")) store(d,true); }}>Delete</button>
        </div>)}
      </> : view === "Project details" ? <form onSubmit={e => {e.preventDefault(); open("Your brief");}}>
        <label>Service<select value={p.index} onChange={e => {
          const index = Number(e.target.value);
          if (p.scope === data[p.index][3] || confirm("Replace your edited scope with the new service template?"))
            update({index, scope: data[index][3]});
        }}>{data.map(([name], i) => <option key={name} value={i}>{name}</option>)}</select></label>
        <label>Project description<textarea required rows={3} value={p.text} onChange={e => update({text:e.target.value})}/></label>
        <div className="row">{field("Location","place","City or remote")}{field("Date or deadline","timing","Flexible")}</div>
        {field("Budget including currency","budget","Open to quotes")}
        <label>Scope and questions<textarea rows={5} value={p.scope} onChange={e => update({scope:e.target.value})}/></label>
        <button className="cta" disabled={!p.text.trim()}>Review brief <span>→</span></button>
      </form> : <>
        <textarea aria-label="Your completed brief" readOnly rows={11} value={output} onFocus={e => e.target.select()}/>
        <a className="cta" download="freelance-brief.txt" href={"data:text/plain;charset=utf-8,"+encodeURIComponent(output)}>Download brief ↓</a>
        <div className="bar">
          <button onClick={() => open("Project details")}>← Edit</button>
          <button onClick={async () => {
            try { await navigator.clipboard.writeText(output); setMessage("Copied."); }
            catch { setMessage("Select the brief and copy it manually."); }
          }}>Copy</button>
          <button onClick={() => store(draft)}>Save draft</button>
        </div>
        <Link href="/jobs/post">Post a project ↗</Link>
        <em> Copy your brief first to paste into the posting form.</em>
      </>}
      <div role="status">{message}</div>
    </dialog>
  </div>;
}
