import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Activity, CalendarDays, Mail, Shield, UserRound } from "lucide-react";
import { motion } from "framer-motion";

export default function Profile() {
  const { user } = useAuth();
  const stats = trpc.dashboard.stats.useQuery();
  const profile = trpc.profile.get.useQuery();
  const displayName = user?.name || profile.data?.name || "Operator";
  const initials = displayName.slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-8"><p className="cyber-kicker">// identity console</p><h1 className="gradient-title mt-2 text-4xl font-bold sm:text-5xl">Profile</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Account identity and persisted usage telemetry for your personal encryption node.</p></div>
      <div className="grid gap-5 lg:grid-cols-[.82fr_1.18fr]">
        <motion.section className="glass-panel p-6 sm:p-7" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><div className="flex items-center gap-4"><Avatar className="h-16 w-16 border border-cyan-300/30"><AvatarFallback className="bg-cyan-400/10 text-2xl text-cyan-100">{initials}</AvatarFallback></Avatar><div><p className="cyber-kicker">authenticated operator</p><h2 className="mt-1 text-2xl font-semibold text-cyan-50">{displayName}</h2></div></div><div className="cyber-rule my-6" /><dl className="space-y-5"><div className="flex gap-3"><UserRound className="mt-0.5 h-4 w-4 text-cyan-300" /><div><dt className="cyber-label">Display name</dt><dd className="mt-1 text-sm text-cyan-50">{displayName}</dd></div></div><div className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 text-cyan-300" /><div><dt className="cyber-label">Email</dt><dd className="mt-1 break-anywhere text-sm text-cyan-50">{user?.email || profile.data?.email || "Private OAuth account"}</dd></div></div><div className="flex gap-3"><CalendarDays className="mt-0.5 h-4 w-4 text-cyan-300" /><div><dt className="cyber-label">Last sign-in</dt><dd className="mt-1 text-sm text-cyan-50">{user?.lastSignedIn ? new Date(user.lastSignedIn).toLocaleString() : "Current session"}</dd></div></div></dl></motion.section>
        <section className="glass-panel p-6 sm:p-7"><div className="flex items-center justify-between"><div><p className="cyber-kicker">usage profile</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Security activity</h2></div><Shield className="h-5 w-5 text-purple-300" /></div><div className="mt-7 grid gap-3 sm:grid-cols-2">{[{ label: "Text encryptions", value: stats.data?.totalEncrypted ?? 0, tone: "text-cyan-200" }, { label: "Text decryptions", value: stats.data?.totalDecrypted ?? 0, tone: "text-cyan-200" }, { label: "File encryptions", value: stats.data?.filesEncrypted ?? 0, tone: "text-purple-200" }, { label: "File decryptions", value: stats.data?.filesDecrypted ?? 0, tone: "text-purple-200" }].map((item) => <div key={item.label} className="rounded-2xl border border-cyan-300/10 bg-black/10 p-4"><p className={`text-3xl font-bold ${item.tone}`}>{stats.isLoading ? "—" : item.value}</p><p className="mt-2 text-sm text-muted-foreground">{item.label}</p></div>)}</div><div className="mt-6 flex items-center gap-3 rounded-2xl border border-cyan-300/10 bg-cyan-400/5 p-4 text-sm text-muted-foreground"><Activity className="h-4 w-4 text-cyan-300" /><span>Statistics are persisted per account and refreshed from the database.</span></div></section>
      </div>
    </div>
  );
}
