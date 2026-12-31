import { useEffect, useState } from "react";
import { MAX_BYTES, MAX_FILES, processImage, type ImageJob, type ImageResult } from "../app/image";
import { download } from "../app/files";
import { BASE } from "../app/env";
import { safeFilename } from "../core/payloads";
import { Link } from "../app/router";
import { Field } from "../app/ui";

type Mode = "compress" | "resize" | "convert";
const COPY: Record<Mode, [string, string]> = {
  compress: ["Compress images", "Make JPEG and WebP files smaller by lowering quality."],
  resize: ["Resize images", "Set exact pixel dimensions or scale by percentage."],
  convert: ["Convert images", "Convert between PNG, JPEG and WebP."],
};
const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function inWorker(job: ImageJob): Promise<ImageResult> {
  if (typeof OffscreenCanvas === "undefined" || typeof Worker === "undefined") return processImage(job);
  return new Promise((resolve, reject) => {
    const w = new Worker(`${BASE}/assets/image.worker.js`, { type: "module" });
    w.onmessage = (e) => (w.terminate(), e.data.error ? reject(new Error(e.data.error)) : resolve(e.data.result));
    w.onerror = () => (w.terminate(), reject(new Error("The image could not be processed.")));
    w.postMessage(job);
  });
}

interface Item { file: File; before: string; after?: string; result?: ImageResult; error?: string }

export function ImageTools({ mode }: { mode?: Mode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<ImageJob["type"]>(mode === "convert" ? "image/png" : "image/webp");
  const [quality, setQuality] = useState(0.8);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [percent, setPercent] = useState("");
  const [lock, setLock] = useState(true);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => () => items.forEach((i) => { URL.revokeObjectURL(i.before); if (i.after) URL.revokeObjectURL(i.after); }), [items]);

  if (!mode)
    return (
      <div className="wrap section">
        <h1>Image tools</h1>
        <p className="lead">Prepare images in your browser. Nothing is uploaded.</p>
        <ul className="index">
          {(Object.keys(COPY) as Mode[]).map((m) => (
            <li key={m}><Link to={`/image-tools/${m}`}><strong>{COPY[m][0]}</strong><span>{COPY[m][1]}</span></Link></li>
          ))}
        </ul>
      </div>
    );

  function add(files: FileList | File[]) {
    const all = [...files];
    const ok = all.filter((f) => ["image/png", "image/jpeg", "image/webp"].includes(f.type) && f.size <= MAX_BYTES).slice(0, MAX_FILES);
    setProblem(ok.length < all.length ? `Only PNG, JPEG or WebP files up to 10 MB are accepted, ${MAX_FILES} at a time. Some files were skipped.` : "");
    setItems(ok.map((file) => ({ file, before: URL.createObjectURL(file) })));
  }

  async function run() {
    setBusy(true);
    const next: Item[] = [];
    for (const item of items) {
      try {
        const num = (s: string) => (Number(s) > 0 ? Number(s) : undefined);
        // With the ratio locked, width wins and height follows.
        const result = await inWorker({
          file: item.file, type: format, quality,
          ...(mode === "resize" ? (num(percent) ? { percent: num(percent) } : lock ? (num(width) ? { width: num(width) } : { height: num(height) }) : { width: num(width), height: num(height) }) : {}),
        });
        next.push({ file: item.file, before: URL.createObjectURL(item.file), result, after: URL.createObjectURL(result.blob) });
      } catch (e) {
        next.push({ file: item.file, before: URL.createObjectURL(item.file), error: (e as Error).message });
      }
    }
    setItems(next);
    setBusy(false);
  }

  const ext = format === "image/jpeg" ? "jpg" : format.split("/")[1]!;

  return (
    <div className="wrap section">
      <h1>{COPY[mode][0]}</h1>
      <p className="lead">{COPY[mode][1]} Files stay on your device.</p>
      <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
        <strong>Drop images here or choose files</strong>
        <span>PNG, JPEG or WebP, up to 10 MB each, 5 per batch</span>
        <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />
      </label>
      {problem && <p className="error" role="alert">{problem}</p>}
      <div className="row filters">
        <Field label="Output format">{(p) => <select {...p} value={format} onChange={(e) => setFormat(e.target.value as ImageJob["type"])}><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select>}</Field>
        {format !== "image/png" && <Field label={`Quality: ${Math.round(quality * 100)}%`}>{(p) => <input {...p} type="range" min={0.3} max={1} step={0.01} value={quality} onChange={(e) => setQuality(+e.target.value)} />}</Field>}
        {mode === "resize" && (
          <>
            <Field label="Width (px)">{(p) => <input {...p} type="number" min={1} value={width} onChange={(e) => { setWidth(e.target.value); setPercent(""); if (lock) setHeight(""); }} />}</Field>
            <Field label="Height (px)">{(p) => <input {...p} type="number" min={1} value={height} onChange={(e) => { setHeight(e.target.value); setPercent(""); if (lock) setWidth(""); }} />}</Field>
            <Field label="Or percent">{(p) => <input {...p} type="number" min={1} max={400} value={percent} onChange={(e) => { setPercent(e.target.value); setWidth(""); setHeight(""); }} />}</Field>
            <label className="check"><input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} />Keep aspect ratio</label>
            <Field label="Preset">{(p) => <select {...p} value="" onChange={(e) => { setWidth(e.target.value); setHeight(""); setPercent(""); setLock(true); }}><option value="">Choose a width</option>{[320, 640, 1080, 1200, 1920].map((n) => <option key={n} value={n}>{n} px wide</option>)}</select>}</Field>
          </>
        )}
      </div>
      {mode === "compress" && format === "image/png" && <p className="help">PNG is lossless, so it will not shrink much. Choose WebP or JPEG.</p>}
      <div className="row">
        <button className="btn primary" disabled={!items.length || busy} onClick={run}>{busy ? "Working…" : COPY[mode][0]}</button>
        <button className="btn ghost" disabled={!items.length} onClick={() => { setItems([]); setProblem(""); }}>Reset</button>
      </div>
      <ul className="images">
        {items.map((i) => (
          <li key={i.before}>
            <figure><img src={i.before} alt={`Original ${i.file.name}`} /><figcaption>{i.file.name}: {size(i.file.size)}{i.result && `, ${i.result.sourceWidth}×${i.result.sourceHeight}`}</figcaption></figure>
            {i.result && i.after && (
              <figure>
                <img src={i.after} alt={`Processed ${i.file.name}`} />
                <figcaption>
                  {size(i.result.blob.size)}, {i.result.width}×{i.result.height}. {i.result.blob.size < i.file.size ? `${Math.round((1 - i.result.blob.size / i.file.size) * 100)}% smaller` : "Not smaller than the original"}
                </figcaption>
                <button className="btn" onClick={() => download(i.result!.blob, safeFilename(i.file.name.replace(/\.[^.]+$/, ""), "image", ext))}>Download</button>
              </figure>
            )}
            {i.error && <p className="error" role="alert">{i.error}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
