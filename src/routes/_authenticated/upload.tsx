import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createLecture, transcribeLecture } from "@/lib/lectures.functions";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { UploadCloud } from "lucide-react";

export const Route = createFileRoute("/_authenticated/upload")({
  component: UploadPage,
});

const MAX_MB = 25;
const ACCEPTED_TYPES = "audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/m4a,audio/mp4,audio/aac,audio/x-aac,audio/ogg,audio/flac,audio/webm";

function UploadPage() {
  const navigate = useNavigate();
  const createFn = useServerFn(createLecture);
  const transcribeFn = useServerFn(transcribeLecture);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("en");
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!file) return toast.error("Choose an audio file");
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Max ${MAX_MB} MB for AI transcription`);
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const path = `${u.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

      // Step 1 – upload file to storage
      setStatus("Uploading audio…");
      setProgress(25);
      const { error: upErr } = await supabase.storage.from("lectures").upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;

      // Step 2 – create lecture DB record
      setProgress(60);
      setStatus("Saving lecture…");
      const { id } = await createFn({ data: { title: title || file.name, audioPath: path, language } });

      // Step 3 – kick off transcription in the background (don't await)
      // We navigate immediately so the user isn't blocked. The lecture page
      // polls for status and updates when transcription finishes.
      setProgress(90);
      setStatus("Starting AI transcription…");
      transcribeFn({ data: { id } }).catch(() => {
        // Errors surface on the lecture detail page via status polling
      });

      setProgress(100);
      toast.success("Lecture uploaded — transcription running in the background!");
      navigate({ to: "/lectures/$id", params: { id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight">Upload a lecture</h1>
      <p className="text-muted-foreground mt-1">MP3, WAV, M4A, AAC, OGG — up to {MAX_MB} MB for AI transcription.</p>

      <Card className="p-6 mt-6 space-y-5">
        <div className="space-y-2">
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Introduction to Neural Networks" />
        </div>
        <div className="space-y-2">
          <Label>Language</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="hi">Hindi</SelectItem>
              <SelectItem value="ta">Tamil</SelectItem>
              <SelectItem value="te">Telugu</SelectItem>
              <SelectItem value="ml">Malayalam</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Audio file</Label>
          <label className="border-2 border-dashed border-border rounded-lg p-8 flex flex-col items-center gap-2 cursor-pointer hover:border-primary/50 transition-colors">
            <UploadCloud className="size-8 text-muted-foreground" />
            <span className="text-sm">{file ? file.name : "Click to choose an audio file"}</span>
            <input
              type="file"
              accept={ACCEPTED_TYPES}
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
        {busy && (
          <div className="space-y-2">
            <Progress value={progress} className="transition-all duration-500" />
            <p className="text-xs text-muted-foreground">{status}</p>
          </div>
        )}
        <Button onClick={submit} disabled={busy || !file} className="w-full">
          {busy ? "Uploading…" : "Upload & transcribe"}
        </Button>
      </Card>
    </div>
  );
}