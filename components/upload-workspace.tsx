"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Upload, X, FileImage, CheckCircle2, AlertCircle } from "lucide-react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function UploadWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectFile(nextFile?: File) {
    setError("");
    if (!nextFile) return;
    if (!ACCEPTED_TYPES.includes(nextFile.type)) {
      setError("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE) {
      setError("This image is larger than 10 MB. Choose a smaller file.");
      return;
    }
    setFile(nextFile);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files?.[0]);
  }

  function removeFile() {
    setFile(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <section className="panel p-4 sm:p-6 mb-8">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold">Start with a product photo</h2>
          <p className="text-xs text-slate-500 mt-1">Upload one clear image of the product you want to work with.</p>
        </div>
        <span className="hidden sm:block text-[10px] tracking-wider text-slate-600">JPG · PNG · WEBP · MAX 10 MB</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => selectFile(event.target.files?.[0])}
        aria-label="Choose a product image"
      />

      {file && preview ? (
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px] items-center rounded-2xl border border-blue-400/20 bg-blue-500/[.035] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-center gap-4 min-w-0">
            <div className="w-full sm:w-36 h-44 sm:h-36 rounded-xl overflow-hidden bg-black/30 border border-white/10 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Selected product preview" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <div className="flex items-center gap-2 text-sm font-medium justify-center sm:justify-start"><CheckCircle2 size={15} className="text-emerald-400" /> Image ready</div>
              <p className="text-xs text-slate-300 mt-2 break-all">{file.name}</p>
              <p className="text-[11px] text-slate-500 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB · {file.type.split("/")[1].toUpperCase()}</p>
              <p className="text-[11px] text-slate-500 mt-3">Your original image stays on this device. It has not been uploaded to a server.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} className="flex-1 rounded-lg border border-white/10 px-3 py-2.5 text-xs text-slate-200 hover:bg-white/[.06] transition">Replace image</button>
            <button type="button" onClick={removeFile} aria-label="Remove selected image" className="rounded-lg border border-white/10 px-3 py-2.5 text-slate-400 hover:text-white hover:bg-white/[.06] transition"><X size={15}/></button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
          onDrop={handleDrop}
          className={`drop-zone min-h-[220px] flex flex-col items-center justify-center text-center px-4 py-8 transition ${dragging ? "border-blue-400 bg-blue-500/10" : ""}`}
        >
          <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 grid place-items-center text-blue-300 mb-4"><ImagePlus size={22}/></div>
          <p className="text-sm font-medium">Drop your product image here</p>
          <p className="text-xs text-slate-500 mt-2">or browse files from your device</p>
          <button type="button" onClick={() => inputRef.current?.click()} className="mt-5 flex items-center gap-2 rounded-lg border border-white/15 bg-white/[.06] px-4 py-2.5 text-xs font-medium hover:bg-white/10 transition"><Upload size={14}/> Choose image</button>
          <p className="text-[10px] text-slate-600 mt-4">JPG, PNG or WEBP · Up to 10 MB · One image at a time</p>
        </div>
      )}

      {error && <p role="alert" className="mt-3 flex items-center gap-2 text-xs text-rose-300"><AlertCircle size={14}/>{error}</p>}
      <div className="flex items-start gap-2 mt-4 text-[11px] text-slate-500"><FileImage size={14} className="shrink-0 mt-0.5"/><p>For the most accurate results, use a well-lit photo where the full product is visible. Product identity preservation will be a core setting in the next step.</p></div>
    </section>
  );
}
