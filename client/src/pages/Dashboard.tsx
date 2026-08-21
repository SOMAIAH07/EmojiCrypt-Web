import { trpc } from "@/lib/trpc";
import { Activity, ArrowUpRight, FileLock2, LockKeyhole, RefreshCw, ShieldCheck, UnlockKeyhole } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const actionLabel: Record<string, string> = {
  encrypt_text: "Text encrypted",
  decrypt_text: "Text decrypted",
  encrypt_file: "File encrypted",
  decrypt_file: "File decrypted",
};

export default function Dashboard() {
  const stats = trpc.dashboard.stats.useQuery();
  const history = trpc.history.list.useQuery({ limit: 12 });
  const statCards = [
    { label: "Total encryptions", value: stats.data?.totalEncrypted ?? 0, icon: LockKeyhole, color: "text-cyan-200" },
    { label: "Total decryptions", value: stats.data?.totalDecrypted ?? 0, icon: UnlockKeyhole, color: "text-cyan-200" },
    { label: "Files encrypted", value: stats.data?.filesEncrypted ?? 0, icon: FileLock2, color: "text-purple-200" },
    { label: "Files decrypted", value: stats.data?.filesDecrypted ?? 0, icon: ShieldCheck, color: "text-purple-200" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="cyber-kicker">// personal telemetry</p><h1 className="gradient-title mt-2 text-4xl font-bold sm:text-5xl">Dashboard</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">A persisted view of your private encryption activity. Nothing here is inferred from browser-only state.</p></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="status-dot" /> live account metrics</div></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{statCards.map((card, index) => { const Icon = card.icon; return <motion.div key={card.label} className="card-hover glass-panel p-5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3, delay: index * .06 }}><div className="flex items-center justify-between"><Icon className={`h-5 w-5 ${card.color}`} /><span className="cyber-meta">0{index + 1}</span></div><p className="mt-7 text-3xl font-bold text-cyan-50">{stats.isLoading ? "—" : card.value}</p><p className="mt-2 text-sm text-muted-foreground">{card.label}</p></motion.div>; })}</div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <section className="glass-panel p-5 sm:p-7"><div className="flex items-center justify-between"><div><p className="cyber-kicker">recent operations</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Activity history</h2></div><Activity className="h-5 w-5 text-cyan-300" /></div>{history.isLoading ? <div className="mt-7 space-y-3">{[1, 2, 3, 4].map((item) => <div key={item} className="cyber-skeleton h-16 rounded-xl" />)}</div> : history.data?.length ? <div className="mt-6 space-y-2">{history.data.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-cyan-300/10 bg-black/10 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-cyan-50">{actionLabel[item.actionType] ?? item.actionType}</p><p className="mt-1 truncate text-xs text-muted-foreground">{item.details || "Operation completed"}</p></div><time className="shrink-0 text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleDateString()}</time></div>)}</div> : <div className="empty-state mt-7 rounded-2xl p-8 text-center text-sm">No activity yet. Your first encryption will appear here.</div>}</section>
        <section className="glass-panel p-5 sm:p-7"><p className="cyber-kicker">quick access</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Open a secure channel</h2><p className="mt-4 text-sm leading-6 text-muted-foreground">Jump straight into the workflow you need, then return here to audit the operation.</p><div className="mt-7 grid gap-3"><Link href="/encrypt" className="neon-button justify-between">Encrypt a message <ArrowUpRight className="h-4 w-4" /></Link><Link href="/decrypt" className="neon-button-secondary justify-between">Decrypt a payload <ArrowUpRight className="h-4 w-4" /></Link></div><div className="cyber-rule my-7" /><div className="flex items-center gap-3 text-sm text-muted-foreground"><RefreshCw className="h-4 w-4 text-cyan-300" /><span>Stats refresh on every visit.</span></div></section>
      </div>
    </div>
  );
}
