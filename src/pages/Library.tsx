import { useEffect, useMemo, useState } from "react";
import { DEFAULT_DESIGN, TEMPLATES, applyTemplate, projectSchema, type Project, type Template } from "../core/design";
import { encodeContent, typeById } from "../core/payloads";
import { qrSrc } from "../app/qrsrc";
import { clearProjects, deleteProject, listProjects, newId, saveProject } from "../app/db";
import { download } from "../app/files";
import { generator, loadProject, notify, resetGenerator, setDesign } from "../app/store";
import { Link, navigate } from "../app/router";
import { Dialog, Field } from "../app/ui";

export function Templates() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Template | null>(null);
  const previews = useMemo(() => new Map(TEMPLATES.map((t) => [t.id, qrSrc("Qivaro template preview", applyTemplate(DEFAULT_DESIGN, t))])), []);
  const list = TEMPLATES.filter((t) => (category === "All" || t.category === category) && t.name.toLowerCase().includes(query.trim().toLowerCase()));
  const apply = (t: Template) => {
    setDesign(applyTemplate(generator.get().design, t));
    notify(`${t.name} applied. Your content is unchanged.`);
    navigate("/generator");
  };
  return (
    <div className="wrap section">
      <h1>Good design starts here.</h1>
      <p className="lead">Explore ready-made styles and customize every detail to make them yours.</p>
      <div className="row filters">
        <Field label="Search templates">{(p) => <input {...p} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />}</Field>
        <Field label="Category">{(p) => <select {...p} value={category} onChange={(e) => setCategory(e.target.value)}>{["All", "Business", "Social", "Creative", "Everyday"].map((c) => <option key={c}>{c}</option>)}</select>}</Field>
        <button className="btn ghost" onClick={() => { setDesign(DEFAULT_DESIGN); notify("Design reset to defaults."); }}>Reset to default design</button>
      </div>
      {list.length === 0 && <p>No templates match. Try a different word or category.</p>}
      <ul className="gallery">
        {list.map((t) => (
          <li key={t.id}>
            <button onClick={() => setSelected(t)}>
              <img src={previews.get(t.id)} alt="" loading="lazy" />
              <span>{t.name}</span>
              <small>{t.category}</small>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={!!selected} onClose={() => setSelected(null)} title={selected?.name ?? ""}>
        {selected && (
          <>
            <img className="thumb large" src={previews.get(selected.id)} alt={`${selected.name} style preview`} />
            <p className="help">Applying a template changes colors, shapes and frame. Your content and logo stay.</p>
            <button className="btn primary wide" onClick={() => apply(selected)}>Apply template</button>
          </>
        )}
      </Dialog>
    </div>
  );
}

export function History() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [type, setTypeFilter] = useState("all");
  const [sort, setSort] = useState("updated");

  const refresh = () => listProjects().then(setProjects, (e: Error) => { setError(e.message); setProjects([]); });
  useEffect(() => void refresh(), []);
  const act = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      await refresh();
      notify(done);
    } catch (e) {
      notify((e as Error).message);
    }
  };

  const shown = (projects ?? [])
    .filter((p) => (type === "all" || p.type === type) && p.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt)));

  async function importFile(file: File) {
    if (file.size > 5 * 1024 * 1024) return notify("That file is over 5 MB.");
    let items: Project[];
    try {
      items = projectSchema.array().max(500).parse(JSON.parse(await file.text()));
    } catch {
      return notify("That file is not a Qivaro project export.");
    }
    // Imports never overwrite existing projects.
    await act(async () => { for (const p of items) await saveProject({ ...p, id: newId() }); }, `Imported ${items.length} projects.`);
  }

  return (
    <div className="wrap section">
      <h1>Saved projects</h1>
      <p className="lead">Your saved projects are stored in this browser. Clearing browser data may remove them.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row filters">
        <Field label="Search by name">{(p) => <input {...p} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />}</Field>
        <Field label="Type">{(p) => <select {...p} value={type} onChange={(e) => setTypeFilter(e.target.value)}><option value="all">All types</option>{[...new Set((projects ?? []).map((x) => x.type))].map((t) => <option key={t} value={t}>{typeById(t).label}</option>)}</select>}</Field>
        <Field label="Sort by">{(p) => <select {...p} value={sort} onChange={(e) => setSort(e.target.value)}><option value="updated">Last updated</option><option value="name">Name</option></select>}</Field>
      </div>
      {projects?.length === 0 && (
        <div className="empty-state">
          <h2>Nothing saved yet.</h2>
          <p>Create your first QR project and choose Save locally to find it here later.</p>
          <Link className="btn primary" to="/generator" onClick={resetGenerator}>Create a QR code</Link>
        </div>
      )}
      {!!projects?.length && shown.length === 0 && <p>No projects match your search.</p>}
      <ul className="projects">
        {shown.map((p) => {
          const enc = encodeContent(p.type, p.values);
          let src = "";
          try {
            if (enc.ok) src = qrSrc(enc.payload, p.design);
          } catch { /* too long to draw: show no thumbnail */ }
          return (
            <li key={p.id}>
              {src && <img src={src} alt="" loading="lazy" />}
              <div>
                <h2>{p.name}</h2>
                <p className="help">{typeById(p.type).label}, updated {new Date(p.updatedAt).toLocaleDateString()}</p>
              </div>
              <div className="actions">
                <button className="btn" onClick={() => { loadProject(p); navigate("/generator"); }}>Edit</button>
                <button className="btn ghost" onClick={() => { const name = prompt("New name", p.name)?.trim(); if (name) void act(() => saveProject({ ...p, name: name.slice(0, 120), updatedAt: new Date().toISOString() }), "Renamed."); }}>Rename</button>
                <button className="btn ghost" onClick={() => act(() => saveProject({ ...p, id: newId(), name: `${p.name} copy`.slice(0, 120) }), "Duplicated.")}>Duplicate</button>
                <button className="btn ghost danger" onClick={() => confirm(`Delete “${p.name}”?`) && act(() => deleteProject(p.id), "Deleted.")}>Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="row">
        <button className="btn" disabled={!projects?.length} onClick={() => confirm("The export contains everything you saved, including any Wi-Fi passwords. Continue?") && download(new Blob([JSON.stringify(projects, null, 2)], { type: "application/json" }), "qivaro-projects.json")}>Export JSON</button>
        <label className="btn file">Import JSON<input type="file" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ""; }} /></label>
        <button className="btn ghost danger" disabled={!projects?.length} onClick={() => confirm("Delete every saved project in this browser? This cannot be undone.") && act(clearProjects, "All local projects deleted.")}>Clear all local data</button>
      </div>
    </div>
  );
}
