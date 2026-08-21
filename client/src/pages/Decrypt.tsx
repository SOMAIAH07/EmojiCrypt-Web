import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, FileKey2, KeyRound, LockOpen, ShieldCheck, UnlockKeyhole } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export default function Decrypt() {
  const [mode, setMode] = useState<"text" | "file">("text");
  const [ciphertext, setCiphertext] = useState("");
  const [password, setPassword] = useState("");
  const [plaintext, setPlaintext] = useState("");
  const [fileId, setFileId] = useState("");
  const [download, setDownload] = useState<{ filename: string; contentBase64: string } | null>(null);
  const textMutation = trpc.encryption.decryptText.useMutation();
  const fileMutation = trpc.files.decrypt.useMutation();

  const submitText = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ciphertext.trim() || !password) return;
    try {
      const result = await textMutation.mutateAsync({ ciphertext, password });
      setPlaintext(result.plaintext);
      toast.success("Payload decrypted", { description: "Integrity verified with the supplied password." });
    } catch (error) {
      setPlaintext("");
      toast.error("Decryption failed", { description: error instanceof Error ? error.message : "The password or payload may be invalid." });
    }
  };

  const submitFile = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsedId = Number(fileId);
    if (!Number.isInteger(parsedId) || parsedId <= 0 || !password) return;
    try {
      const result = await fileMutation.mutateAsync({ fileId: parsedId, password });
      setDownload({ filename: result.filename, contentBase64: result.contentBase64 });
      toast.success("File decrypted", { description: "Your original file is ready to download." });
    } catch (error) {
      toast.error("File decryption failed", { description: error instanceof Error ? error.message : "Please verify the receipt ID and password." });
    }
  };

  const saveFile = () => {
    if (!download) return;
    const blob = new Blob([base64ToBytes(download.contentBase64)]);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = download.filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const busy = textMutation.isPending || fileMutation.isPending;

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-8"><p className="cyber-kicker">// inbound recovery</p><h1 className="gradient-title mt-2 text-4xl font-bold sm:text-5xl">Decrypt</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Reverse the emoji-to-byte mapping on the server, then verify and recover the original message or file.</p></div>
      <div className="mb-5 flex w-fit gap-2 rounded-2xl border border-cyan-400/10 bg-black/20 p-1"><button className={`rounded-xl px-4 py-2 text-sm transition ${mode === "text" ? "bg-cyan-400/15 text-cyan-100" : "text-muted-foreground"}`} onClick={() => setMode("text")}><UnlockKeyhole className="mr-2 inline h-4 w-4" />Text</button><button className={`rounded-xl px-4 py-2 text-sm transition ${mode === "file" ? "bg-purple-400/15 text-purple-100" : "text-muted-foreground"}`} onClick={() => setMode("file")}><FileKey2 className="mr-2 inline h-4 w-4" />File</button></div>
      {mode === "text" ? <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
        <motion.form onSubmit={submitText} className="glass-panel p-5 sm:p-7" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}><div className="flex items-center justify-between"><div><p className="cyber-kicker">payload input</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Emoji ciphertext</h2></div><KeyRound className="h-5 w-5 text-cyan-300" /></div><label className="mt-7 block text-sm text-muted-foreground">Protected message<textarea className="neon-input mt-2 min-h-48 p-4 text-xl leading-9" value={ciphertext} onChange={(event) => setCiphertext(event.target.value)} placeholder="Paste emoji ciphertext here…" required /></label><label className="mt-5 block text-sm text-muted-foreground">Decryption password<input className="neon-input mt-2 h-12 px-4 text-sm" value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Use the original passphrase" required /></label><Button className="neon-button mt-6 w-full" disabled={busy || !ciphertext.trim() || !password}>{busy ? "Decrypting…" : "Recover plaintext"}</Button></motion.form>
        <motion.section className="glass-panel p-5 sm:p-7" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}><div className="flex items-center justify-between"><div><p className="cyber-kicker">verified output</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Plain text</h2></div><ShieldCheck className="h-5 w-5 text-cyan-300" /></div>{plaintext ? <div className="output-surface mt-7 min-h-48 whitespace-pre-wrap rounded-2xl p-5 text-sm leading-7 text-cyan-50">{plaintext}</div> : <div className="empty-state mt-7 flex min-h-48 items-center justify-center rounded-2xl p-5 text-center text-sm">Recovered plaintext will appear here after integrity verification.</div>}<div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><LockOpen className="h-4 w-4 text-cyan-300" />Authenticated decryption · wrong passwords are rejected</div></motion.section>
      </div> : <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
        <form onSubmit={submitFile} className="glass-panel p-5 sm:p-7"><p className="cyber-kicker">vault receipt</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Recover a file</h2><label className="mt-7 block text-sm text-muted-foreground">Encrypted file ID<input className="neon-input mt-2 h-12 px-4 text-sm" inputMode="numeric" value={fileId} onChange={(event) => setFileId(event.target.value)} placeholder="Example: 42" required /></label><label className="mt-5 block text-sm text-muted-foreground">Decryption password<input className="neon-input mt-2 h-12 px-4 text-sm" value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Use the original passphrase" required /></label><Button className="neon-button-secondary mt-6 w-full" disabled={busy || !fileId || !password}>{busy ? "Recovering file…" : "Decrypt file"}</Button></form>
        <section className="glass-panel p-5 sm:p-7"><p className="cyber-kicker">recovered artifact</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Download</h2>{download ? <div className="mt-7 rounded-2xl border border-purple-300/20 bg-purple-400/5 p-5"><p className="font-medium text-purple-100">{download.filename}</p><p className="mt-2 text-sm text-muted-foreground">The decrypted bytes are held only for this browser action.</p><Button className="neon-button-secondary mt-5" onClick={saveFile}><Download className="h-4 w-4" />Download original</Button></div> : <div className="empty-state mt-7 flex min-h-48 items-center justify-center rounded-2xl p-5 text-center text-sm">A valid file receipt and password will unlock the original download.</div>}</section>
      </div>}
    </div>
  );
}
