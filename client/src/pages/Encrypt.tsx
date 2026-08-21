import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FileLock2, LockKeyhole, Copy, Download, CheckCircle2, Upload, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

const SUPPORTED_TYPES = [
  { label: "TXT", mime: "text/plain", ext: ".txt" },
  { label: "PDF", mime: "application/pdf", ext: ".pdf" },
  { label: "DOCX", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: ".docx" },
  { label: "PNG", mime: "image/png", ext: ".png" },
  { label: "JPG", mime: "image/jpeg", ext: ".jpg,.jpeg" },
  { label: "ZIP", mime: "application/zip", ext: ".zip" },
];
const ACCEPT = SUPPORTED_TYPES.flatMap((item) => item.ext.split(",")).join(",");

function bytesToBase64(buffer: ArrayBuffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    const slice = bytes.subarray(index, index + chunk);
    binary += String.fromCharCode.apply(null, Array.prototype.slice.call(slice));
  }
  return btoa(binary);
}

export default function Encrypt() {
  const [mode, setMode] = useState<"text" | "file">("text");
  const [plaintext, setPlaintext] = useState("");
  const [password, setPassword] = useState("");
  const [ciphertext, setCiphertext] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileResult, setFileResult] = useState<{ fileId: number; filename: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const textMutation = trpc.encryption.encryptText.useMutation();
  const fileMutation = trpc.files.encrypt.useMutation();

  const copyText = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const submitText = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!plaintext.trim() || !password) return;
    try {
      const result = await textMutation.mutateAsync({ plaintext, password });
      setCiphertext(result.ciphertext);
      toast.success("Text encrypted", { description: "Your emoji ciphertext is ready to copy." });
    } catch (error) {
      toast.error("Encryption failed", { description: error instanceof Error ? error.message : "Please try again." });
    }
  };

  const submitFile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file || !password) return;
    try {
      const contentBase64 = bytesToBase64(await file.arrayBuffer());
      const result = await fileMutation.mutateAsync({ filename: file.name, mimeType: file.type, contentBase64, password });
      setFileResult({ fileId: result.fileId, filename: result.filename });
      toast.success("File encrypted", { description: "The encrypted artifact is stored in your private file vault." });
    } catch (error) {
      toast.error("File encryption failed", { description: error instanceof Error ? error.message : "Please verify the file type." });
    }
  };

  const busy = textMutation.isPending || fileMutation.isPending;

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><p className="cyber-kicker">// outbound protection</p><h1 className="gradient-title mt-2 text-4xl font-bold sm:text-5xl">Encrypt</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Turn text or a supported file into an authenticated payload. Passwords never leave the server-side encryption boundary.</p></div><div className="security-pill self-start"><ShieldCheck className="mr-2 h-4 w-4" /> AES-256-GCM</div></div>

      <div className="mb-5 flex w-fit gap-2 rounded-2xl border border-cyan-400/10 bg-black/20 p-1"><button className={`rounded-xl px-4 py-2 text-sm transition ${mode === "text" ? "bg-cyan-400/15 text-cyan-100" : "text-muted-foreground hover:text-cyan-100"}`} onClick={() => setMode("text")}><LockKeyhole className="mr-2 inline h-4 w-4" />Text</button><button className={`rounded-xl px-4 py-2 text-sm transition ${mode === "file" ? "bg-purple-400/15 text-purple-100" : "text-muted-foreground hover:text-purple-100"}`} onClick={() => setMode("file")}><FileLock2 className="mr-2 inline h-4 w-4" />File</button></div>

      {mode === "text" ? <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
        <motion.form onSubmit={submitText} className="glass-panel p-5 sm:p-7" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center justify-between"><div><p className="cyber-kicker">payload input</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Plain text</h2></div><LockKeyhole className="h-5 w-5 text-cyan-300" /></div>
          <label className="mt-7 block text-sm text-muted-foreground">Message<textarea className="neon-input mt-2 min-h-48 p-4 text-sm leading-6" value={plaintext} onChange={(event) => setPlaintext(event.target.value)} placeholder="Write the message you want to protect…" required /></label>
          <label className="mt-5 block text-sm text-muted-foreground">Encryption password<input className="neon-input mt-2 h-12 px-4 text-sm" value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Use a strong passphrase" required /></label>
          <Button className="neon-button mt-6 w-full" disabled={busy || !plaintext.trim() || !password}>{busy ? "Encrypting…" : "Generate emoji ciphertext"}</Button>
        </motion.form>
        <motion.section className="glass-panel p-5 sm:p-7" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center justify-between"><div><p className="cyber-kicker">ciphertext output</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Emoji payload</h2></div><span className="status-dot" /></div>
          {ciphertext ? <><div className="output-surface emoji-output mt-7 min-h-48 rounded-2xl p-5 text-xl leading-9 text-cyan-100">{ciphertext}</div><div className="mt-4 flex flex-wrap gap-2"><Button className="neon-button" onClick={() => copyText(ciphertext)}>{copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy payload"}</Button><Button className="neon-button-secondary" onClick={() => { const blob = new Blob([ciphertext], { type: "text/plain" }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "emojicrypt-payload.txt"; anchor.click(); URL.revokeObjectURL(url); }}><Download className="h-4 w-4" />Download</Button></div></> : <div className="empty-state mt-7 flex min-h-48 items-center justify-center rounded-2xl p-5 text-center text-sm">Your protected output will appear here.</div>}
          <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-cyan-300" />Auth tag included · nonce generated server-side</div>
        </motion.section>
      </div> : <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
        <motion.form onSubmit={submitFile} className="glass-panel p-5 sm:p-7" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
          <p className="cyber-kicker">artifact input</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Secure a file</h2>
          <label className="mt-7 block text-sm text-muted-foreground">Supported file<input className="neon-input mt-2 p-3 text-sm" type="file" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></label>
          <div className="mt-4 flex flex-wrap gap-2">{SUPPORTED_TYPES.map((item) => <span className="file-chip" key={item.label}>{item.label}</span>)}</div>
          <label className="mt-5 block text-sm text-muted-foreground">Encryption password<input className="neon-input mt-2 h-12 px-4 text-sm" value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Use a strong passphrase" required /></label>
          <Button className="neon-button-secondary mt-6 w-full" disabled={busy || !file || !password}>{busy ? "Encrypting file…" : "Encrypt and store file"}</Button>
        </motion.form>
        <section className="glass-panel p-5 sm:p-7"><p className="cyber-kicker">vault receipt</p><h2 className="mt-2 text-2xl font-semibold text-cyan-50">Storage status</h2>{fileResult ? <div className="mt-7 rounded-2xl border border-purple-300/20 bg-purple-400/5 p-5"><div className="flex items-center gap-3 text-purple-100"><CheckCircle2 className="h-5 w-5" /><span className="font-medium">{fileResult.filename}</span></div><p className="mt-4 text-sm leading-6 text-muted-foreground">Encrypted artifact #{fileResult.fileId} is stored in your private S3-backed vault. Use Decrypt to recover the original file.</p><Button className="neon-button-secondary mt-5" onClick={() => window.location.href = "/decrypt"}>Open decryptor</Button></div> : <div className="empty-state mt-7 flex min-h-48 flex-col items-center justify-center rounded-2xl p-5 text-center"><Upload className="mb-3 h-7 w-7 text-purple-300" /><p className="text-sm">Choose a supported file to receive a storage receipt.</p></div>}</section>
      </div>}
    </div>
  );
}
