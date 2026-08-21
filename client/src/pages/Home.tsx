import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Shield, ArrowUpRight, LockKeyhole, FileLock2, Activity, Terminal, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const features = [
  { icon: LockKeyhole, title: "AES-256-GCM", copy: "Authenticated encryption performed server-side with SHA-256 key derivation and fresh nonces." },
  { icon: Sparkles, title: "Emoji-compatible", copy: "The 256-symbol alphabet stays byte-for-byte compatible with the original Go CLI." },
  { icon: FileLock2, title: "Files, safely stored", copy: "Encrypt supported files and retain them through managed S3 storage instead of browser memory." },
  { icon: Activity, title: "Personal telemetry", copy: "Every operation is persisted to your account history and reflected in your dashboard." },
];

export default function Home() {
  const { user, loading } = useAuth();
  const primaryHref = user ? "/encrypt" : getLoginUrl();
  const primaryAction = user ? "Open encryptor" : "Enter secure workspace";

  return (
    <div className="public-shell app-shell cyber-grid">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="EmojiCrypt home">
          <div className="brand-mark grid h-10 w-10 place-items-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-200"><Shield className="h-5 w-5" /></div>
          <div><p className="font-bold tracking-tight text-cyan-50">EmojiCrypt</p><p className="cyber-sidebar-tag">secure text / file node</p></div>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4" aria-label="Main navigation">
          {user ? <><Link href="/dashboard" className="hidden text-sm text-muted-foreground transition hover:text-cyan-200 sm:inline">Dashboard</Link><Link href="/profile" className="hidden text-sm text-muted-foreground transition hover:text-cyan-200 sm:inline">Profile</Link><Link href="/encrypt" className="neon-button px-3 py-2 text-sm">Encrypt <ArrowUpRight className="h-4 w-4" /></Link></> : <button className="neon-button px-3 py-2 text-sm" onClick={() => { window.location.href = getLoginUrl(); }}>Sign in <ArrowUpRight className="h-4 w-4" /></button>}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-20">
        <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55 }}>
            <p className="cyber-kicker mb-5">// private communications toolkit</p>
            <h1 className="max-w-4xl text-5xl font-bold leading-[.98] tracking-tight text-cyan-50 sm:text-7xl">Your secrets, in a <span className="gradient-title">language only you can read.</span></h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">A secure workspace for text and file encryption, built around authenticated AES-256-GCM and a deliberately playful emoji ciphertext layer.</p>
            <div className="cta-group mt-9 justify-start">
              <a href={primaryHref} className="neon-button px-5 py-3">{primaryAction}<ArrowUpRight className="h-4 w-4" /></a>
              <a href="#signals" className="neon-button-secondary px-5 py-3">Inspect the system</a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-muted-foreground"><span className="security-pill">AES-256-GCM</span><span className="security-pill">256 emoji symbols</span><span className="security-pill">server-side only</span></div>
          </motion.div>

          <motion.div className="scanline glass-panel p-5 sm:p-7" initial={{ opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .55, delay: .08 }}>
            <div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="status-dot" /><span className="cyber-kicker">live encryption node</span></div><Terminal className="h-4 w-4 text-purple-300" /></div>
            <div className="cyber-divider my-5" />
            <div className="space-y-5 font-mono text-sm">
              <div><span className="text-purple-300">$</span> status --secure</div>
              <div className="rounded-xl border border-cyan-300/15 bg-black/20 p-4 text-cyan-100"><p className="text-cyan-300">CHANNEL</p><p className="mt-1 text-lg">AES-GCM / EMOJI-256</p><p className="mt-2 text-xs text-muted-foreground">authenticated payloads · random nonce per operation</p></div>
              <div><span className="text-purple-300">$</span> encrypt --mode=emoji</div>
              <div className="break-anywhere rounded-xl border border-purple-300/15 bg-purple-400/5 p-4 text-2xl tracking-[.2em]">😀😃😄😁😆😅🤣😂😊😇🙂🙃😉😌😍🥰</div>
              <div className="flex items-center justify-between text-xs text-muted-foreground"><span>integrity verified</span><span className="text-cyan-300">READY</span></div>
            </div>
          </motion.div>
        </section>

        <section id="signals" className="scroll-anchor mt-28">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="cyber-kicker">// system signals</p><h2 className="mt-2 text-3xl font-bold text-cyan-50 sm:text-4xl">Simple surface. Serious primitives.</h2></div><p className="max-w-sm text-sm leading-6 text-muted-foreground">The interface stays expressive while the cryptographic work remains deliberately boring, auditable, and server-side.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map((feature, index) => { const Icon = feature.icon; return <motion.article key={feature.title} className="card-hover glass-panel p-5" initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .35, delay: index * .05 }}><Icon className="h-6 w-6 text-cyan-200" /><h3 className="mt-5 text-lg font-semibold text-cyan-50">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.copy}</p></motion.article>; })}</div>
        </section>

        <section className="mt-24 grid gap-4 lg:grid-cols-[.9fr_1.1fr]">
          <div className="glass-panel border-purple-glow p-6"><p className="cyber-kicker text-purple-200">// operator note</p><p className="mt-4 text-2xl font-semibold leading-tight text-purple-50">A private workspace for the moments that should not become permanent internet content.</p><p className="mt-5 text-sm leading-6 text-muted-foreground">Create an account with Manus OAuth, then keep your activity, files, and security stats in one personal cockpit.</p></div>
          <div className="glass-panel p-6"><div className="flex items-center justify-between"><p className="cyber-kicker">// workflow</p><span className="text-xs text-muted-foreground">01 — 04</span></div><div className="mt-6 grid gap-4 sm:grid-cols-4">{["Authenticate", "Encrypt", "Store", "Audit"].map((label, index) => <div key={label} className="border-l border-cyan-300/30 pl-3"><p className="font-mono text-xs text-cyan-300">0{index + 1}</p><p className="mt-2 text-sm font-medium text-cyan-50">{label}</p></div>)}</div></div>
        </section>
      </main>
      <footer className="cyber-footer mx-auto flex w-full max-w-7xl items-center justify-between border-t border-cyan-400/10 px-5 py-6 sm:px-8"><span><strong>EmojiCrypt</strong> / encrypted by design</span><span>{loading ? "connecting…" : user ? "authenticated session" : "public gateway"}</span></footer>
    </div>
  );
}
