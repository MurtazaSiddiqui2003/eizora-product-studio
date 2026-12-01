import {
  ArrowUpRight, ImagePlus, WandSparkles, Scan, Layers3, PanelsTopLeft,
  History, Settings2, HelpCircle, Sparkles, ChevronDown, Plus, Command,
  Images, SlidersHorizontal, Shirt, Camera, Eraser, LayoutTemplate
} from "lucide-react";

const navItems = [
  { label: "Create", icon: WandSparkles, active: true },
  { label: "My creations", icon: Images },
  { label: "Brand assets", icon: Layers3 },
];

const tools = [
  { title: "Product photography", description: "Turn a simple product shot into studio-quality imagery.", icon: Camera, tag: "CORE TOOL" },
  { title: "Lifestyle & model shots", description: "Place products in realistic scenes and on models.", icon: Shirt, tag: "AI SCENES" },
  { title: "Background studio", description: "Remove, replace or completely reimagine backgrounds.", icon: Eraser, tag: "EDITING" },
  { title: "Listing graphics", description: "Create polished marketplace and promotional visuals.", icon: LayoutTemplate, tag: "COMMERCE" },
];

export default function Home() {
  return (
    <main className="studio-shell flex">
      <aside className="sidebar flex flex-col px-4 py-6">
        <div className="flex items-center gap-3 px-2 mb-10">
          <div className="brand-mark">E</div>
          <div className="brand-copy">
            <div className="text-[14px] font-semibold tracking-wide">EIZORA</div>
            <div className="text-[10px] tracking-[.2em] text-slate-500">PRODUCT STUDIO</div>
          </div>
        </div>

        <div className="px-2 mb-3 text-[10px] font-semibold tracking-[.18em] text-slate-600 nav-label">WORKSPACE</div>
        <nav className="space-y-1">
          {navItems.map(({label,icon:Icon,active}) => (
            <a key={label} href="#" className={`nav-link ${active ? "active" : ""}`}>
              <Icon size={17}/><span className="nav-label">{label}</span>
            </a>
          ))}
        </nav>

        <div className="px-2 mt-9 mb-3 text-[10px] font-semibold tracking-[.18em] text-slate-600 nav-label">PREFERENCES</div>
        <nav className="space-y-1">
          <a href="#" className="nav-link"><History size={17}/><span className="nav-label">Recent activity</span></a>
          <a href="#" className="nav-link"><Settings2 size={17}/><span className="nav-label">Settings</span></a>
        </nav>

        <div className="sidebar-footer mt-auto panel p-3">
          <div className="flex items-center gap-2 text-xs font-medium"><Sparkles size={14} className="text-blue-400"/> Your creative space</div>
          <p className="text-[11px] leading-relaxed text-slate-500 mt-2">A better product image starts with a simple upload.</p>
        </div>
        <div className="mt-4 px-2 text-[10px] text-slate-600 nav-label">POWERED BY EIZORA LABS</div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="h-[68px] border-b border-white/[.07] flex items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500"><span>Workspace</span><span>/</span><span className="text-slate-200">Create</span></div>
          <div className="flex items-center gap-3">
            <button className="hidden sm:flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400"><Command size={13}/> Shortcuts</button>
            <button className="flex items-center gap-2 rounded-lg bg-white/[.06] px-3 py-2 text-xs text-slate-300"><div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-400 to-blue-700 grid place-items-center text-[10px] font-bold text-white">E</div><span className="hidden sm:inline">Guest workspace</span><ChevronDown size={13}/></button>
          </div>
        </header>

        <div className="mx-auto max-w-[1180px] px-5 py-9 sm:px-8 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs text-blue-300 mb-3"><Sparkles size={14}/> THE PRODUCT IMAGE WORKSPACE</div>
              <h1 className="text-3xl sm:text-[38px] font-semibold tracking-[-.045em]">Make every product <span className="text-blue-400">stand out.</span></h1>
              <p className="text-sm text-slate-400 mt-3 max-w-xl leading-relaxed">Create polished, on-brand product visuals from the photos you already have. Start with a tool or bring your own creative direction.</p>
            </div>
            <button className="flex items-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-400 transition px-4 py-3 text-sm font-medium text-white shadow-lg shadow-blue-950/40"><Plus size={16}/> New project</button>
          </div>

          <div className="panel p-4 sm:p-6 mb-8">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div><h2 className="text-sm font-semibold">Start with a product photo</h2><p className="text-xs text-slate-500 mt-1">Upload an image to begin creating.</p></div>
              <span className="hidden sm:block text-[10px] tracking-wider text-slate-600">JPG · PNG · WEBP</span>
            </div>
            <div className="drop-zone min-h-[220px] flex flex-col items-center justify-center text-center px-4 py-8">
              <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 grid place-items-center text-blue-300 mb-4"><ImagePlus size={22}/></div>
              <p className="text-sm font-medium">Drop your product image here</p>
              <p className="text-xs text-slate-500 mt-2">or browse files from your device</p>
              <button className="mt-5 rounded-lg border border-white/15 bg-white/[.06] px-4 py-2.5 text-xs font-medium hover:bg-white/10 transition">Choose image</button>
              <p className="text-[10px] text-slate-600 mt-4">Your original product details should remain true to the source.</p>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <div><h2 className="text-base font-semibold">Choose your creative tool</h2><p className="text-xs text-slate-500 mt-1">Guided workflows when you want them. Creative freedom when you need it.</p></div>
            <button className="hidden sm:flex items-center gap-2 text-xs text-slate-400 hover:text-white">Explore all <ArrowUpRight size={14}/></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {tools.map(({title,description,icon:Icon,tag}) => (
              <button key={title} className="tool-card">
                <div className="flex items-center justify-between mb-6"><div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-300 grid place-items-center"><Icon size={18}/></div><span className="text-[9px] tracking-[.14em] text-slate-600">{tag}</span></div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="text-xs leading-relaxed text-slate-500 mt-2 min-h-10">{description}</p>
                <div className="flex items-center justify-between mt-5 text-xs text-slate-400"><span>Open tool</span><ArrowUpRight size={14}/></div>
              </button>
            ))}
          </div>

          <div className="panel mt-8 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3"><div className="h-9 w-9 rounded-xl bg-violet-500/10 text-violet-300 grid place-items-center shrink-0"><Sparkles size={17}/></div><div><h3 className="text-sm font-semibold">Have a specific idea?</h3><p className="text-xs text-slate-500 mt-1">Describe the scene, mood or edit you want to create.</p></div></div>
            <button className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-xs text-slate-300 hover:bg-white/[.05]"><WandSparkles size={14}/> Open prompt workspace</button>
          </div>
          <footer className="mt-10 flex items-center justify-between text-[10px] text-slate-600"><span>© 2026 Eizora Labs</span><span className="flex items-center gap-3"><a href="#" className="hover:text-slate-400">Help</a><a href="#" className="hover:text-slate-400">Feedback</a></span></footer>
        </div>
      </section>
    </main>
  );
}
