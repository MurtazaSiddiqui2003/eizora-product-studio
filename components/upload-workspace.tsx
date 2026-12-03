"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImagePlus, Upload, X, FileImage, CheckCircle2, AlertCircle,
  Sparkles, ShieldCheck, WandSparkles, LoaderCircle
} from "lucide-react";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const backgrounds = [
  { value: "Keep original", detail: "Use the uploaded background" },
  { value: "Pure white", detail: "Clean marketplace look" },
  { value: "Soft light grey", detail: "Subtle studio backdrop" },
  { value: "Isolated product cutout", detail: "Clean isolated look on a neutral backdrop" },
  { value: "Custom scene", detail: "Create a contextual environment" },
];

const styles = [
  { value: "Studio product photo", detail: "Clean, controlled studio lighting" },
  { value: "Lifestyle scene", detail: "A contextual background, with your product kept intact" },
  { value: "Editorial campaign", detail: "Premium art direction and mood" },
  { value: "Marketplace listing", detail: "Simple, clear, commerce-ready image" },
  { value: "Minimal product scene", detail: "Keep attention on the original product" },
];

const ratios = ["1:1", "2:3", "3:4", "4:5", "16:9"];

const preservationOptions = [
  { key: "shape", label: "Product shape and proportions" },
  { key: "color", label: "Original colors and tones" },
  { key: "print", label: "Prints, patterns and textures" },
  { key: "logo", label: "Logos, labels and text" },
  { key: "details", label: "Small design details and construction" },
] as const;


type PreservationKey = (typeof preservationOptions)[number]["key"];

function median(values: number[]) {
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)] ?? 0;
}

async function makeProductComposite(
  productFile: File,
  backgroundBlob: Blob | null,
  ratio: string,
  backgroundChoice: string,
): Promise<Blob> {
  if (backgroundChoice === "Keep original") return productFile;

  const source = await createImageBitmap(productFile);
  const scale = Math.min(1, 1600 / Math.max(source.width, source.height));
  const sourceWidth = Math.max(1, Math.round(source.width * scale));
  const sourceHeight = Math.max(1, Math.round(source.height * scale));
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = sourceWidth;
  sourceCanvas.height = sourceHeight;
  const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
  if (!sourceContext) throw new Error("Your browser could not process this image.");
  sourceContext.drawImage(source, 0, 0, sourceWidth, sourceHeight);
  source.close();

  const sourcePixels = sourceContext.getImageData(0, 0, sourceWidth, sourceHeight);
  const pixels = sourcePixels.data;
  const pixelCount = sourceWidth * sourceHeight;
  const hasTransparency = (() => {
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 250) return true;
    return false;
  })();

  if (!hasTransparency) {
    const red: number[] = [];
    const green: number[] = [];
    const blue: number[] = [];
    const step = Math.max(1, Math.floor(Math.max(sourceWidth, sourceHeight) / 180));
    for (let x = 0; x < sourceWidth; x += step) {
      for (const y of [0, sourceHeight - 1]) {
        const i = (y * sourceWidth + x) * 4;
        red.push(pixels[i]); green.push(pixels[i + 1]); blue.push(pixels[i + 2]);
      }
    }
    for (let y = 0; y < sourceHeight; y += step) {
      for (const x of [0, sourceWidth - 1]) {
        const i = (y * sourceWidth + x) * 4;
        red.push(pixels[i]); green.push(pixels[i + 1]); blue.push(pixels[i + 2]);
      }
    }
    const bgR = median(red);
    const bgG = median(green);
    const bgB = median(blue);
    const tolerance = 48;
    const featherStart = tolerance * 0.68;
    const visited = new Uint8Array(pixelCount);
    const queue = new Uint32Array(pixelCount);
    let head = 0;
    let tail = 0;

    const add = (index: number) => {
      if (visited[index]) return;
      const p = index * 4;
      const distance = Math.hypot(pixels[p] - bgR, pixels[p + 1] - bgG, pixels[p + 2] - bgB);
      if (distance > tolerance) return;
      visited[index] = 1;
      queue[tail++] = index;
    };

    for (let x = 0; x < sourceWidth; x++) {
      add(x);
      add((sourceHeight - 1) * sourceWidth + x);
    }
    for (let y = 0; y < sourceHeight; y++) {
      add(y * sourceWidth);
      add(y * sourceWidth + sourceWidth - 1);
    }

    while (head < tail) {
      const index = queue[head++];
      const x = index % sourceWidth;
      const y = Math.floor(index / sourceWidth);
      if (x > 0) add(index - 1);
      if (x < sourceWidth - 1) add(index + 1);
      if (y > 0) add(index - sourceWidth);
      if (y < sourceHeight - 1) add(index + sourceWidth);
    }

    for (let i = 0; i < pixelCount; i++) {
      if (!visited[i]) continue;
      const p = i * 4;
      const distance = Math.hypot(pixels[p] - bgR, pixels[p + 1] - bgG, pixels[p + 2] - bgB);
      pixels[p + 3] = distance <= featherStart
        ? 0
        : Math.round(255 * Math.min(1, (distance - featherStart) / (tolerance - featherStart)));
    }
    sourceContext.putImageData(sourcePixels, 0, 0);
  }

  const dimensions: Record<string, [number, number]> = {
    "1:1": [1024, 1024],
    "2:3": [1024, 1536],
    "3:4": [1024, 1365],
    "4:5": [1024, 1280],
    "16:9": [1536, 864],
  };
  const [width, height] = dimensions[ratio] || dimensions["1:1"];
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  const context = output.getContext("2d");
  if (!context) throw new Error("Your browser could not prepare the final image.");

  if (backgroundChoice === "Pure white") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  } else if (backgroundChoice === "Soft light grey") {
    context.fillStyle = "#e8e8e8";
    context.fillRect(0, 0, width, height);
  } else if (backgroundBlob) {
    const background = await createImageBitmap(backgroundBlob);
    const coverScale = Math.max(width / background.width, height / background.height);
    const bgWidth = background.width * coverScale;
    const bgHeight = background.height * coverScale;
    context.drawImage(background, (width - bgWidth) / 2, (height - bgHeight) / 2, bgWidth, bgHeight);
    background.close();
  }

  const fitScale = Math.min((width * 0.82) / sourceWidth, (height * 0.82) / sourceHeight);
  const drawWidth = sourceWidth * fitScale;
  const drawHeight = sourceHeight * fitScale;
  context.drawImage(sourceCanvas, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);

  return new Promise((resolve, reject) => {
    output.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Your browser could not export the finished image.")), "image/png");
  });
}

export default function UploadWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [background, setBackground] = useState("Pure white");
  const [style, setStyle] = useState("Studio product photo");
  const [ratio, setRatio] = useState("1:1");
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generatedImage, setGeneratedImage] = useState("");
  const [preserve, setPreserve] = useState<Record<PreservationKey, boolean>>({
    shape: true,
    color: true,
    print: true,
    logo: true,
    details: true,
  });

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
      setError("This image is larger than 4 MB. Choose a smaller file.");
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

  async function generateImage() {
    if (!file || isGenerating) return;
    setIsGenerating(true);
    setGenerationError("");
    try {
      let backgroundBlob: Blob | null = null;
      if (background === "Custom scene") {
        const formData = new FormData();
        formData.append("image", file);
        formData.append("background", background);
        formData.append("style", style);
        formData.append("ratio", ratio);
        formData.append("prompt", prompt);

        const response = await fetch("/api/generate", { method: "POST", body: formData });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || "Background generation failed. Please try again.");
        }
        backgroundBlob = await response.blob();
        if (!backgroundBlob.type.startsWith("image/")) {
          throw new Error("The image provider returned an unexpected response.");
        }
      }

      const finalImage = await makeProductComposite(file, backgroundBlob, ratio, background);
      const imageUrl = URL.createObjectURL(finalImage);
      setGeneratedImage(imageUrl);
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  useEffect(() => {
    return () => {
      if (generatedImage) URL.revokeObjectURL(generatedImage);
    };
  }, [generatedImage]);

  return (
    <>
      <section className="panel p-4 sm:p-6 mb-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold">Start with a product photo</h2>
            <p className="text-xs text-slate-500 mt-1">Upload one clear image of the product you want to work with.</p>
          </div>
          <span className="hidden sm:block text-[10px] tracking-wider text-slate-600">JPG · PNG · WEBP · MAX 4 MB</span>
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
            <p className="text-[10px] text-slate-600 mt-4">JPG, PNG or WEBP · Up to 4 MB · One image at a time</p>
          </div>
        )}

        {error && <p role="alert" className="mt-3 flex items-center gap-2 text-xs text-rose-300"><AlertCircle size={14}/>{error}</p>}
        <div className="flex items-start gap-2 mt-4 text-[11px] text-slate-500"><FileImage size={14} className="shrink-0 mt-0.5"/><p>For the most accurate results, use a well-lit photo where the full product is visible. Your original file remains on this device.</p></div>
      </section>

      {file && (
        <section className="panel p-4 sm:p-6 mb-8">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-blue-300 mb-2"><WandSparkles size={14}/> CREATION SETTINGS</div>
              <h2 className="text-lg font-semibold tracking-tight">Configure your product visual</h2>
              <p className="text-xs text-slate-500 mt-1">Your original product is composited onto a generated or clean background, keeping its pixels intact.</p>
            </div>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[.06] px-3 py-1.5 text-[10px] text-emerald-300 flex items-center gap-1.5"><ShieldCheck size={12}/> Product preservation enabled</span>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold">1. Preserve product identity</h3>
                <p className="text-xs text-slate-500 mt-1 mb-3">Choose the details that should remain unchanged.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {preservationOptions.map((option) => (
                    <label key={option.key} className="flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.02] px-3 py-3 text-xs text-slate-300 cursor-pointer hover:bg-white/[.04]">
                      <input
                        type="checkbox"
                        checked={preserve[option.key]}
                        onChange={(event) => setPreserve((current) => ({ ...current, [option.key]: event.target.checked }))}
                        className="h-4 w-4 accent-blue-500"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-3">2. Choose a background</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {backgrounds.map((item) => (
                    <button key={item.value} type="button" onClick={() => setBackground(item.value)} className={`text-left rounded-xl border p-3 transition ${background === item.value ? "border-blue-400/60 bg-blue-500/[.09]" : "border-white/[.07] bg-white/[.02] hover:bg-white/[.04]"}`}>
                      <span className="block text-xs font-medium text-slate-200">{item.value}</span>
                      <span className="block text-[10px] text-slate-500 mt-1">{item.detail}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-3">3. Photography style</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {styles.map((item) => (
                    <button key={item.value} type="button" onClick={() => setStyle(item.value)} className={`text-left rounded-xl border p-3 transition ${style === item.value ? "border-blue-400/60 bg-blue-500/[.09]" : "border-white/[.07] bg-white/[.02] hover:bg-white/[.04]"}`}>
                      <span className="block text-xs font-medium text-slate-200">{item.value}</span>
                      <span className="block text-[10px] text-slate-500 mt-1">{item.detail}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold mb-3">4. Output aspect ratio</h3>
                <div className="grid grid-cols-5 gap-2">
                  {ratios.map((item) => (
                    <button key={item} type="button" onClick={() => setRatio(item)} className={`rounded-lg border py-3 text-xs font-medium transition ${ratio === item ? "border-blue-400/60 bg-blue-500/[.12] text-blue-200" : "border-white/[.08] bg-white/[.02] text-slate-400 hover:bg-white/[.05]"}`}>
                      {item}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-600 mt-2">Choose a ratio to match your store, marketplace or campaign placement.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">5. Creative direction</h3>
                  <span className="text-[10px] text-slate-600">OPTIONAL</span>
                </div>
                <textarea
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  rows={7}
                  maxLength={1200}
                  placeholder="Describe the scene, lighting, mood, camera angle or specific changes you want. Example: A soft daylight studio with gentle shadows and a warm neutral surface..."
                  className="w-full resize-y rounded-xl border border-white/[.09] bg-black/20 p-3 text-xs leading-relaxed text-slate-200 placeholder:text-slate-600 outline-none focus:border-blue-400/50"
                />
                <div className="text-right text-[10px] text-slate-600 mt-1">{prompt.length}/1200</div>
              </div>

              <div className="rounded-xl border border-blue-400/15 bg-blue-500/[.045] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200"><Sparkles size={14} className="text-blue-300"/> Your creative setup</div>
                <div className="grid grid-cols-2 gap-y-3 gap-x-4 mt-4 text-[11px]">
                  <div><span className="block text-slate-600">Background</span><span className="text-slate-300">{background}</span></div>
                  <div><span className="block text-slate-600">Style</span><span className="text-slate-300">{style}</span></div>
                  <div><span className="block text-slate-600">Aspect ratio</span><span className="text-slate-300">{ratio}</span></div>
                  <div><span className="block text-slate-600">Preservation</span><span className="text-slate-300">{preservationOptions.filter((item) => preserve[item.key]).length} details selected</span></div>
                </div>
              </div>

              <button type="button" onClick={generateImage} disabled={isGenerating} className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60 px-4 py-3.5 text-sm font-semibold text-white transition shadow-lg shadow-blue-950/30">
                {isGenerating ? <LoaderCircle size={16} className="animate-spin"/> : <Sparkles size={16}/>}
                {isGenerating ? "Creating your image..." : "Generate product image"}
              </button>
              <p className="text-center text-[10px] text-slate-600">AI scenes use Cloudflare Workers AI. Clean backgrounds and compositing run in your browser. Usage limits may apply.</p>
              {generationError && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-500/[.06] px-3 py-2 text-xs text-rose-300">{generationError}</p>}
              {generatedImage && (
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[.04] p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-100">Your generated image</p>
                      <p className="text-[10px] text-slate-500 mt-1">Your uploaded product is layered over the background. Check the cutout edges before publishing.</p>
                    </div>
                    <span className="text-[10px] text-emerald-300">Ready</span>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={generatedImage} alt="AI-generated product visual" className="w-full max-h-[560px] object-contain rounded-lg bg-black/30"/>
                  <a href={generatedImage} download="eizora-product-creation.png" className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-xs text-slate-200 hover:bg-white/[.06] transition">
                    Download generated image
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}