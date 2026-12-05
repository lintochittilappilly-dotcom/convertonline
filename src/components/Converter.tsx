import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { reasonFor, useCapabilities } from "../lib/capabilities";
import { convertFile, formatBytes, kindOf, ServerRequired } from "../lib/convert";
import { targetKey, type Category } from "../lib/data";
import { Glyph } from "./Marks";

type Job = {
  id: string;
  file: File;
  status: "queued" | "working" | "done" | "failed";
  output?: { url: string; name: string; size: number; before: number };
  error?: string;
};

let serial = 0;

/** What the dock says while a run is in flight: honest about it being real work. */
const workingStatus = (elapsed: number) =>
  `${elapsed > 0 ? `${elapsed}s` : "Starting"} — uploading and encoding on the service. Keep this tab open.`;

/** The line under a job's name: result sizes, progress, or why it stayed queued. */
function describe(job: Job, elapsed: number) {
  if (job.output) {
    const { before, size } = job.output;
    const saved = Math.round((1 - size / Math.max(1, before)) * 100);
    const change = saved > 0 ? ` · ${saved}% smaller` : saved < 0 ? ` · ${-saved}% larger` : "";
    return `${formatBytes(before)} → ${formatBytes(size)}${change}`;
  }
  if (job.status === "working") return elapsed > 0 ? `converting… ${elapsed}s` : "converting…";
  if (job.error) return job.error;
  return `${formatBytes(job.file.size)} · ready`;
}

export function Converter({
  category,
  initialTarget,
}: {
  category: Category;
  initialTarget?: string;
}) {
  const first = category.targets.find((t) => targetKey(t) === initialTarget) ?? category.targets[0];
  const [targetId, setTargetId] = useState(targetKey(first));
  const [quality, setQuality] = useState(0.82);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  /** A clock while work is in flight: a video job can take several seconds. */
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    setElapsed(0);
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(id);
  }, [busy]);
  const inputRef = useRef<HTMLInputElement>(null);

  const target = category.targets.find((t) => targetKey(t) === targetId) ?? category.targets[0];
  const isMerge = target.op === "merge-pdf";
  const capabilities = useCapabilities();
  const blockedReason = reasonFor(capabilities, category.slug, target);
  const wantsQuality = Boolean(category.quality) && (target.ext === "jpg" || target.ext === "webp");
  const pending = jobs.filter((j) => j.status === "queued").length;
  /** Arrows only appear while every row is a queued input, so the visible order is the page order. */
  const canReorder = isMerge && jobs.length > 1 && jobs.every((job) => job.status === "queued");

  const optionFor = (option: (typeof category.targets)[number]) => {
    const reason = reasonFor(capabilities, category.slug, option);
    return (
      <option
        key={targetKey(option)}
        value={targetKey(option)}
        disabled={Boolean(reason)}
        title={reason ?? undefined}
      >
        {option.label}
        {reason ? " — unavailable" : ""}
      </option>
    );
  };

  const addFiles = (incoming: FileList | null) => {
    if (busy || !incoming || incoming.length === 0) return;
    const added = Array.from(incoming).map<Job>((file) => {
      const kind = kindOf(file);
      const fits = category.kinds.includes(kind) && (!isMerge || kind === "pdf");
      return {
        id: `job-${(serial += 1)}`,
        file,
        status: fits ? "queued" : "failed",
        error: fits
          ? undefined
          : isMerge
            ? `${file.name} is not a PDF. Merge PDFs only takes PDF files.`
            : `${file.name} is not a ${category.kinds.join(" / ")} file.`,
      };
    });
    setNotice(null);
    setJobs((prev) => [...prev, ...added]);
  };

  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  };

  const openPicker = () => inputRef.current?.click();

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  const remove = (id: string) => {
    setJobs((prev) => {
      const gone = prev.find((j) => j.id === id);
      if (gone?.output) URL.revokeObjectURL(gone.output.url);
      return prev.filter((j) => j.id !== id);
    });
  };

  const move = (id: string, delta: -1 | 1) => {
    setJobs((prev) => {
      const index = prev.findIndex((job) => job.id === id);
      const next = index + delta;
      if (index < 0 || next < 0 || next >= prev.length) return prev;
      const reordered = [...prev];
      [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
      return reordered;
    });
  };

  const patch = (id: string, changes: Partial<Job>) => {
    setJobs((prev) => prev.map((job) => (job.id === id ? { ...job, ...changes } : job)));
  };

  const setStatus = (ids: Set<string>, status: Job["status"]) => {
    setJobs((prev) =>
      prev.map((job) => (ids.has(job.id) ? { ...job, status, error: undefined } : job)),
    );
  };

  /**
   * Carry the reason on each row and leave the inputs queued, so the same files can
   * be retried with Convert instead of being picked again.
   */
  const failRun = (ids: Set<string>, message: string) => {
    setJobs((prev) =>
      prev.map((job) => (ids.has(job.id) ? { ...job, status: "queued", error: message } : job)),
    );
  };

  const clearAll = () => {
    jobs.forEach((j) => j.output && URL.revokeObjectURL(j.output.url));
    setJobs([]);
    setNotice(null);
  };

  const changeTarget = (id: string) => {
    setTargetId(id);
    setNotice(null);
    setJobs((prev) =>
      prev.map((job) => {
        if (job.output) URL.revokeObjectURL(job.output.url);
        return job.status === "done" ? { ...job, status: "queued", output: undefined } : job;
      }),
    );
  };

  const run = async () => {
    if (busy) return;
    const queue = jobs.filter((j) => j.status === "queued");
    if (queue.length === 0) return;
    if (isMerge) {
      const strays = queue.filter((job) => kindOf(job.file) !== "pdf");
      if (strays.length > 0) {
        setNotice(
          `Merge PDFs only takes PDF files. Remove ${
            strays.length === 1 ? strays[0].file.name : `${strays.length} non-PDF files`
          }, then convert.`,
        );
        return;
      }
      if (queue.length < 2) {
        setNotice("Merging needs at least two PDFs. Add another file, then convert.");
        return;
      }
    }
    setBusy(true);
    setNotice(null);

    if (isMerge) {
      const files = queue.map((job) => job.file);
      const ids = new Set(queue.map((job) => job.id));
      setStatus(ids, "working");
      try {
        const output = await convertFile(files[0], target, quality, category.slug, files.slice(1));
        const url = URL.createObjectURL(output.blob);
        setJobs((prev) => {
          prev.forEach((job) => job.output && URL.revokeObjectURL(job.output.url));
          const merged: Job = {
            id: `job-${(serial += 1)}`,
            file: files[0],
            status: "done",
            output: { url, name: output.name, size: output.size, before: output.before },
          };
          return [merged];
        });
      } catch (error) {
        failRun(ids, error instanceof Error ? error.message : "The merge failed.");
      }
      setBusy(false);
      return;
    }

    for (const job of queue) {
      patch(job.id, { status: "working" });
      try {
        const output = await convertFile(job.file, target, quality, category.slug);
        const url = URL.createObjectURL(output.blob);
        patch(job.id, {
          status: "done",
          output: { url, name: output.name, size: output.size, before: output.before },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "That conversion failed.";
        if (error instanceof ServerRequired) {
          failRun(new Set([job.id]), message);
          break;
        }
        patch(job.id, { status: "failed", error: message });
      }
    }

    setBusy(false);
  };

  return (
    <div className={busy ? "dock is-busy" : "dock"}>
      <div
        className={dragging ? "drop is-drag" : "drop"}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        onClick={openPicker}
        onKeyDown={onKey}
        role="button"
        tabIndex={0}
        aria-label="Add files to convert"
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={category.accept}
          className="file-input"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <span className="drop-icon">
          <Glyph name="upload" />
        </span>
        <p className="drop-title">
          Drop your {category.kinds[0] === "image" ? "images" : "files"} here, or click to browse
        </p>
        <p className="drop-note">Several files at once · up to 100 MB each</p>
      </div>

      <div className="dock-controls">
        <label className="field">
          <span className="field-label">Convert to</span>
          <select value={targetId} onChange={(event) => changeTarget(event.target.value)}>
            {category.targets.some((t) => t.client) && (
              <optgroup label="In your browser">
                {category.targets.filter((t) => t.client).map(optionFor)}
              </optgroup>
            )}
            {category.targets.some((t) => !t.client) && (
              <optgroup label="On the conversion server">
                {category.targets.filter((t) => !t.client).map(optionFor)}
              </optgroup>
            )}
          </select>
        </label>

        {wantsQuality && (
          <label className="field field-quality">
            <span className="field-label">Quality · {Math.round(quality * 100)}%</span>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(quality * 100)}
              onChange={(event) => setQuality(Number(event.target.value) / 100)}
            />
          </label>
        )}

        <div className="dock-actions">
          {jobs.length > 0 && (
            <button type="button" className="btn btn-quiet btn-sm" onClick={clearAll} disabled={busy}>
              Clear
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={run}
            disabled={busy || pending === 0 || Boolean(blockedReason)}
          >
            {busy ? "Converting…" : pending > 1 ? `Convert ${pending} files` : "Convert"}
            {!busy && <Glyph name="arrow" className="btn-glyph" />}
          </button>
        </div>
      </div>

      {target.client ? (
        <p className="dock-foot">
          <span className="pill pill-local">No upload</span>
          {target.label} is written in this tab — the file never leaves your device.
        </p>
      ) : (
        <p className="dock-foot">
          <span className="pill pill-server">Server</span>
          {isMerge
            ? "Merge PDFs combines every queued file into one, top file first. Use the arrows to choose the page order."
            : `${target.label} runs on the local conversion service: the file is uploaded, converted and deleted.`}
        </p>
      )}

      {(blockedReason || notice) && (
        <div className="notice" role="status">
          <Glyph name="info" className="notice-icon" />
          <div>
            <strong>{blockedReason ? "This conversion is not available" : "That conversion did not run"}</strong>
            <p>{blockedReason ?? notice}</p>
          </div>
        </div>
      )}

      {jobs.length > 0 && (
        <ul className="jobs">
          {jobs.map((job, index) => {
            return (
              <li className={`job is-${job.status}`} key={job.id}>
                <span className="job-dot" aria-hidden="true" />
                <div className="job-name">
                  <strong>{job.output ? job.output.name : job.file.name}</strong>
                  <span>{describe(job, elapsed)}</span>
                </div>
                {canReorder && (
                  <div className="job-order">
                    <button
                      type="button"
                      className="order-btn"
                      aria-label={`Move ${job.file.name} earlier`}
                      onClick={() => move(job.id, -1)}
                      disabled={busy || index === 0}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="order-btn"
                      aria-label={`Move ${job.file.name} later`}
                      onClick={() => move(job.id, 1)}
                      disabled={busy || index === jobs.length - 1}
                    >
                      ↓
                    </button>
                  </div>
                )}
                {job.output && (
                  <a className="btn btn-sm btn-ghost" href={job.output.url} download={job.output.name}>
                    <Glyph name="download" className="btn-glyph" />
                    Download
                  </a>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove ${job.file.name}`}
                  onClick={() => remove(job.id)}
                  disabled={busy}
                >
                  <Glyph name="close" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {busy && (
        <p className="dock-foot dock-status" role="status" aria-live="polite">
          <span className="pill pill-server">Working</span>
          {workingStatus(elapsed)}
        </p>
      )}

      <div className="dock-progress" aria-hidden="true" />
    </div>
  );
}
