import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { TEMPLATES, PATTERNS, EYES, applyTemplate, readiness, type Design } from "../core/design";
import { QR_TYPES, encodeContent, safeFilename, typeById, type Field as FieldDef } from "../core/payloads";
import { encodeQR, type QRMatrix } from "../core/qr";
import { buildScene, toSVG, type Scene } from "../core/render";
import { exportQR, type ExportOptions, type Format } from "../app/export";
import { download, readLogo } from "../app/files";
import { newId, saveProject } from "../app/db";
import { generator, notify, resetGenerator, setDesign, setType, setValue } from "../app/store";
import { Color, Dialog, Field } from "../app/ui";
import { Icon } from "../app/icons";
import { qrSrc, styled } from "../app/qrsrc";
import { EXAMPLES } from "../app/content";

interface Rendered { qr: QRMatrix; scene: Scene; payload: string; src: string }

const title = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

function ContentField({ def, value, error }: { def: FieldDef; value: string; error?: string }) {
  if (def.kind === "checkbox")
    return (
      <label className="check">
        <input type="checkbox" checked={value === "true"} onChange={(e) => setValue(def.name, String(e.target.checked))} />
        {def.label}
      </label>
    );
  return (
    <Field label={def.required ? `${def.label} (required)` : def.label} error={error} help={def.help}>
      {(p) => {
        const common = { ...p, value, onChange: (e: { target: { value: string } }) => setValue(def.name, e.target.value) };
        if (def.kind === "textarea") return <textarea {...common} rows={4} maxLength={5000} placeholder={def.placeholder} />;
        if (def.kind === "select") return <select {...common} value={value || def.options![0]}>{def.options!.map((o) => <option key={o}>{o}</option>)}</select>;
        return <input {...common} type={def.kind === "url" ? "url" : def.kind ?? "text"} maxLength={2000} placeholder={def.placeholder} autoComplete="off" />;
      }}
    </Field>
  );
}

function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o}>
          <input type="radio" name={legend} checked={value === o} onChange={() => onChange(o)} />
          <span>{title(o)}</span>
        </label>
      ))}
    </fieldset>
  );
}

function DesignControls({ d }: { d: Design }) {
  const [logoError, setLogoError] = useState("");
  const thumbs = useMemo(() => new Map(TEMPLATES.map((t) => [t.id, qrSrc("Qivaro", styled(t.id, { frame: "" }))])), []);
  return (
    <>
      <details className="panel" open>
        <summary>Style</summary>
        <div className="swatches" role="group" aria-label="Templates">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="swatch" onClick={() => setDesign(applyTemplate(d, t))}>
              <img src={thumbs.get(t.id)} alt="" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </details>
      <details className="panel">
        <summary>Colors</summary>
        <div className="row">
          <Color label="Code" value={d.fg} onChange={(fg) => setDesign({ fg })} />
          <Color label="Background" value={d.bg} onChange={(bg) => setDesign({ bg })} />
        </div>
        <button className="btn ghost" onClick={() => setDesign({ fg: d.bg, bg: d.fg, outerColor: d.bg, innerColor: d.bg })}>Swap code and background</button>
        <label className="check"><input type="checkbox" checked={d.transparent} onChange={(e) => setDesign({ transparent: e.target.checked })} />Transparent background</label>
        <Field label="Gradient">
          {(p) => (
            <select {...p} value={d.gradient} onChange={(e) => setDesign({ gradient: e.target.value as Design["gradient"] })}>
              <option value="none">None</option><option value="linear">Linear</option><option value="radial">Radial</option>
            </select>
          )}
        </Field>
        {d.gradient !== "none" && <Color label="Second color" value={d.fg2} onChange={(fg2) => setDesign({ fg2 })} />}
        {d.gradient === "linear" && (
          <Field label={`Rotation: ${d.rotation}°`}>{(p) => <input {...p} type="range" min={0} max={360} step={15} value={d.rotation} onChange={(e) => setDesign({ rotation: +e.target.value })} />}</Field>
        )}
      </details>
      <details className="panel">
        <summary>Pattern and corners</summary>
        <Choice legend="Pattern" options={PATTERNS} value={d.pattern} onChange={(pattern) => setDesign({ pattern })} />
        <Choice legend="Outer corner shape" options={EYES} value={d.outerEye} onChange={(outerEye) => setDesign({ outerEye })} />
        <Choice legend="Inner corner shape" options={EYES} value={d.innerEye} onChange={(innerEye) => setDesign({ innerEye })} />
        <div className="row">
          <Color label="Outer corner" value={d.outerColor} onChange={(outerColor) => setDesign({ outerColor })} />
          <Color label="Inner corner" value={d.innerColor} onChange={(innerColor) => setDesign({ innerColor })} />
        </div>
      </details>
      <details className="panel">
        <summary>Logo</summary>
        <Field label="Upload a logo (PNG, JPEG, WebP or SVG, up to 2 MB)" error={logoError}>
          {(p) => (
            <input
              {...p}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={async (e) => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                try {
                  setDesign({ ...(await readLogo(file)), ec: "H" });
                  setLogoError("");
                  notify("Logo added. Error correction set to H.");
                } catch (err) {
                  setLogoError((err as Error).message);
                }
                input.value = "";
              }}
            />
          )}
        </Field>
        {d.logo && (
          <>
            <Field label={`Logo width: ${Math.round(d.logoSize * 100)}% of the code`}>
              {(p) => <input {...p} type="range" min={0.1} max={0.3} step={0.01} value={d.logoSize} onChange={(e) => setDesign({ logoSize: +e.target.value })} />}
            </Field>
            <label className="check"><input type="checkbox" checked={d.logoPlate} onChange={(e) => setDesign({ logoPlate: e.target.checked })} />Clear space behind the logo</label>
            <button className="btn ghost" onClick={() => setDesign({ logo: null })}>Remove logo</button>
          </>
        )}
      </details>
      <details className="panel">
        <summary>Frame</summary>
        <div className="chips">
          {["", "Scan me", "Visit website", "View menu", "Follow us", "Get in touch"].map((f) => (
            <button key={f} className="chip" aria-pressed={d.frame === f} onClick={() => setDesign({ frame: f })}>{f || "No frame"}</button>
          ))}
        </div>
        <Field label="Custom text">{(p) => <input {...p} value={d.frame} maxLength={28} onChange={(e) => setDesign({ frame: e.target.value })} />}</Field>
        <Color label="Frame" value={d.frameColor} onChange={(frameColor) => setDesign({ frameColor })} />
      </details>
      <details className="panel">
        <summary>Error correction and margin</summary>
        <Field label="Error correction">
          {(p) => (
            <select {...p} value={d.ec} onChange={(e) => setDesign({ ec: e.target.value as Design["ec"] })}>
              <option value="L">L, about 7% recovery</option><option value="M">M, about 15%</option><option value="Q">Q, about 25%</option><option value="H">H, about 30%</option>
            </select>
          )}
        </Field>
        <Field label={`Quiet zone: ${d.quiet} modules`} help="4 is recommended.">
          {(p) => <input {...p} type="range" min={0} max={10} value={d.quiet} onChange={(e) => setDesign({ quiet: +e.target.value })} />}
        </Field>
      </details>
    </>
  );
}

export function GeneratorWorkspace({ initialType, heading }: { initialType?: string; heading?: boolean }) {
  const state = generator.use();
  const { values, design } = state;
  const [dialog, setDialog] = useState<"export" | "full" | null>(null);
  const [surface, setSurface] = useState("light");
  const [zoom, setZoom] = useState(100);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({ format: "png", pixels: 1024, quality: 0.92, page: "a4", widthMm: 100 });
  const [filename, setFilename] = useState("");

  useEffect(() => {
    const wanted = initialType ?? new URLSearchParams(location.search).get("type");
    if (wanted) setType(wanted);
    setTried(false);
  }, [initialType]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => generator.get().dirty && e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, []);

  const type = typeById(state.type);
  const deferred = useDeferredValue({ type: state.type, values, design });
  const encoded = useMemo(() => encodeContent(deferred.type, deferred.values), [deferred.type, deferred.values]);
  const result = useMemo((): Rendered | { error: string } | null => {
    if (!encoded.ok) return null;
    try {
      const qr = encodeQR(encoded.payload, deferred.design.ec);
      const scene = buildScene(qr, deferred.design);
      return { qr, scene, payload: encoded.payload, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toSVG(scene, deferred.design, 800))}` };
    } catch (err) {
      return { error: (err as Error).message };
    }
  }, [encoded, deferred.design]);

  const ready = result && !("error" in result) ? result : null;
  const check = ready ? readiness(deferred.design, ready.qr.version, ready.qr.size, options.pixels) : null;
  const errors = encoded.ok ? {} : encoded.errors;
  const baseName = filename || state.name;
  const ext = options.format === "jpeg" ? "jpg" : options.format;

  async function save() {
    if (!ready) return setTried(true);
    if (state.type === "wifi" && values.password && !confirm("Saving stores the Wi-Fi password, unencrypted, in this browser. Save anyway?")) return;
    const now = new Date().toISOString();
    const name = state.name || values.label || `${type.label} QR`;
    const id = state.projectId ?? newId();
    try {
      await saveProject({ schema: 1, id, name, type: state.type, values, design, createdAt: now, updatedAt: now });
      generator.set({ projectId: id, name, dirty: false });
      notify("Saved in this browser.");
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function doExport() {
    if (!ready) return;
    setBusy(true);
    try {
      const { blob, note } = await exportQR(ready.scene, deferred.design, options);
      download(blob, safeFilename(baseName, `qivaro-${state.type === "url" ? "website" : state.type}-qr`, ext));
      notify(note ?? `Downloaded ${options.format.toUpperCase()} (${Math.max(1, Math.round(blob.size / 1024))} KB).`);
      setDialog(null);
    } catch (err) {
      notify(`We couldn’t export this file. ${(err as Error).message} Try a smaller size or another format.`);
    }
    setBusy(false);
  }

  const openExport = () => (ready ? setDialog("export") : setTried(true));
  const H = heading ? "h1" : "h2";

  return (
    <section className="workspace" aria-label="QR generator">
      <div className="workspace-head">
        <H>Create your QR code</H>
        <div className="actions">
          <button className="btn ghost" onClick={() => (!state.dirty || confirm("Clear your content and design?")) && (resetGenerator(), setTried(false))}>Reset</button>
          <button className="btn" onClick={save}>Save locally</button>
          <button className="btn primary" onClick={openExport}>Download</button>
        </div>
      </div>

      <div className="columns">
        <nav className="types" aria-label="QR type">
          {QR_TYPES.map((t) => (
            <button key={t.id} aria-pressed={state.type === t.id} onClick={() => { setType(t.id); setTried(false); }}>
              <Icon name={t.id} />
              {t.label}
            </button>
          ))}
        </nav>

        <div className="config">
          <form onSubmit={(e) => (e.preventDefault(), openExport())} noValidate>
            <div className="form-head">
              <h3>1. Add your {type.label.toLowerCase()} details</h3>
              {EXAMPLES[type.id] && <button type="button" className="chip" onClick={() => { if (!Object.values(values).some(Boolean) || confirm("Replace what you typed with an example?")) generator.set({ values: { ...EXAMPLES[type.id] }, dirty: true }); }}>Fill an example</button>}
            </div>
            <p className="help">{type.blurb} {type.note}</p>
            {tried && !encoded.ok && <p className="error summary" role="alert">Fix {Object.keys(errors).length === 1 ? "1 field" : `${Object.keys(errors).length} fields`} to create your code.</p>}
            {type.fields.map((f) => (
              <ContentField key={`${type.id}.${f.name}`} def={f} value={values[f.name] ?? ""} error={tried || values[f.name] ? errors[f.name] : undefined} />
            ))}
            <Field label="Project name (optional)">{(p) => <input {...p} value={state.name} maxLength={80} onChange={(e) => generator.set({ name: e.target.value })} />}</Field>
          </form>
          <h3 className="step-title">2. Make it yours</h3>
          <DesignControls d={design} />
        </div>

        <div className="preview" id="preview">
          <h3 className="step-title">3. Check and download</h3>
          <div className="stage" data-surface={surface}>
            {ready ? (
              <img src={ready.src} alt={`Your ${type.label} QR code`} style={{ width: `${zoom}%` }} />
            ) : (
              <div className="empty">
                <p>{result && "error" in result ? result.error : "Your code appears here once the required fields are filled in."}</p>
              </div>
            )}
          </div>
          <div className="row tools">
            <label>Surface
              <select value={surface} onChange={(e) => setSurface(e.target.value)}>
                <option value="light">Light</option><option value="dark">Dark</option><option value="print">Paper</option>
              </select>
            </label>
            <label>Zoom<input type="range" min={40} max={100} value={zoom} onChange={(e) => setZoom(+e.target.value)} /></label>
            <button className="btn ghost" disabled={!ready} onClick={() => setDialog("full")}>Full screen</button>
          </div>
          {ready && check && (
            <>
              <div className="readiness" data-status={check.status} role="status">
                <strong>{check.status}</strong>
                {check.notes.length > 0 && <ul>{check.notes.map((n) => <li key={n.text}>{n.text}</li>)}</ul>}
                <p className="help">These checks find common design problems. They cannot guarantee scanning on every device, so test before printing.</p>
              </div>
              <dl className="meta">
                <div><dt>Type</dt><dd>{type.label}, static</dd></div>
                <div><dt>Version</dt><dd>{ready.qr.version} ({ready.qr.size}×{ready.qr.size})</dd></div>
                <div><dt>Correction</dt><dd>{ready.qr.ecLevel}</dd></div>
                <div><dt>Payload</dt><dd>{[...ready.payload].length} characters, {new TextEncoder().encode(ready.payload).length} bytes</dd></div>
              </dl>
            </>
          )}
        </div>
      </div>

      <div className="mobile-bar">
        <a className="btn" href="#preview">Preview</a>
        <button className="btn primary" onClick={openExport}>Download</button>
      </div>

      <Dialog open={dialog === "full" && !!ready} onClose={() => setDialog(null)} title="Scan to test">
        {ready && <div className="stage" data-surface="light"><img src={ready.src} alt={`Your ${type.label} QR code`} /></div>}
      </Dialog>

      <Dialog open={dialog === "export"} onClose={() => setDialog(null)} title="Download your code">
        {ready && <img className="thumb" src={ready.src} alt="" />}
        <Field label="File name">{(p) => <input {...p} value={filename} placeholder={state.name || `qivaro-${state.type}-qr`} onChange={(e) => setFilename(e.target.value)} />}</Field>
        <Choice legend="Format" options={["png", "svg", "jpeg", "webp", "pdf"] as const} value={options.format} onChange={(format: Format) => setOptions({ ...options, format })} />
        {options.format !== "pdf" && (
          <Field label="Width in pixels">
            {(p) => (
              <>
                <input {...p} type="number" min={128} max={4096} list="sizes" value={options.pixels || ""} onChange={(e) => setOptions({ ...options, pixels: +e.target.value })} onBlur={() => setOptions((o) => ({ ...o, pixels: Math.min(4096, Math.max(128, Math.round(o.pixels) || 1024)) }))} />
                <datalist id="sizes">{[256, 512, 1024, 2048, 4096].map((n) => <option key={n} value={n} />)}</datalist>
              </>
            )}
          </Field>
        )}
        {(options.format === "jpeg" || options.format === "webp") && (
          <Field label={`Quality: ${Math.round(options.quality * 100)}%`}>{(p) => <input {...p} type="range" min={0.6} max={1} step={0.01} value={options.quality} onChange={(e) => setOptions({ ...options, quality: +e.target.value })} />}</Field>
        )}
        {options.format === "pdf" && (
          <div className="row">
            <Field label="Page">{(p) => <select {...p} value={options.page} onChange={(e) => setOptions({ ...options, page: e.target.value as "a4" | "letter" })}><option value="a4">A4</option><option value="letter">US Letter</option></select>}</Field>
            <Field label="Code width (mm)">{(p) => <input {...p} type="number" min={20} max={190} value={options.widthMm} onChange={(e) => setOptions({ ...options, widthMm: Math.min(190, +e.target.value) })} />}</Field>
          </div>
        )}
        <label className="check"><input type="checkbox" checked={design.transparent} onChange={(e) => setDesign({ transparent: e.target.checked })} />Transparent background</label>
        {options.format === "jpeg" && design.transparent && <p className="error">JPEG has no transparency. The background will be white.</p>}
        <button className="btn primary wide" disabled={busy || !ready || (options.format !== "pdf" && (options.pixels < 128 || options.pixels > 4096))} onClick={doExport}>
          {busy ? "Preparing…" : `Download ${options.format.toUpperCase()}`}
        </button>
      </Dialog>
    </section>
  );
}

