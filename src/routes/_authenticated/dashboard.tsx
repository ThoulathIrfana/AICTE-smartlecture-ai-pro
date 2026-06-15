import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listLectures, deleteLecture } from "@/lib/lectures.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Upload, FileAudio, Sparkles, Trash2, Search, Clock, CheckCircle, Brain, Filter } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

const STATUS_COLORS: Record<string, string> = {
  uploaded: "secondary",
  transcribing: "outline",
  transcribed: "default",
  summarized: "default",
};

const STATUS_LABELS: Record<string, string> = {
  uploaded: "Uploaded",
  transcribing: "Transcribing…",
  transcribed: "Transcribed",
  summarized: "Summarized",
};

function Dashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const listFn = useServerFn(listLectures);
  const deleteFn = useServerFn(deleteLecture);

  const { data, isLoading } = useQuery({
    queryKey: ["lectures"],
    queryFn: () => listFn(),
    refetchInterval: (q) => {
      const lecs = q.state.data ?? [];
      const busy = lecs.some((l) => l.status === "transcribing" || l.status === "uploaded");
      return busy ? 5000 : false;
    },
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const lectures = data ?? [];

  const filtered = lectures.filter((l) => {
    const matchSearch = l.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const deleteM = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Lecture deleted");
      qc.invalidateQueries({ queryKey: ["lectures"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Delete failed"),
  });

  const stats = [
    { label: "Total lectures", value: lectures.length, icon: FileAudio, color: "text-blue-500" },
    {
      label: "Transcribed",
      value: lectures.filter((l) => l.status === "transcribed" || l.status === "summarized" || l.summary).length,
      icon: CheckCircle,
      color: "text-green-500",
    },
    { label: "Summarized", value: lectures.filter((l) => !!l.summary).length, icon: Brain, color: "text-purple-500" },
    {
      label: "In progress",
      value: lectures.filter((l) => l.status === "transcribing" || l.status === "uploaded").length,
      icon: Clock,
      color: "text-amber-500",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Lectures</h1>
          <p className="text-muted-foreground mt-1">Upload audio and turn it into notes, summaries, and quizzes.</p>
        </div>
        <Button asChild size="lg">
          <Link to="/upload">
            <Upload className="size-4" /> New lecture
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5 flex items-center gap-4">
            <div className={`size-10 rounded-xl bg-accent grid place-items-center ${s.color}`}>
              <s.icon className="size-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-bold mt-0.5">{s.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Search + Filter */}
      {lectures.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search lectures…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="size-4 text-muted-foreground shrink-0" />
            {["all", "uploaded", "transcribing", "transcribed"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  statusFilter === s
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border hover:bg-accent"
                }`}
              >
                {s === "all" ? "All" : STATUS_LABELS[s] ?? s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Lecture list */}
      {isLoading ? (
        <div className="grid gap-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="p-4 h-20 animate-pulse bg-accent/40" />
          ))}
        </div>
      ) : lectures.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="size-14 rounded-2xl gradient-bg grid place-items-center text-white mx-auto mb-4">
            <Sparkles className="size-7" />
          </div>
          <h2 className="text-xl font-semibold">No lectures yet</h2>
          <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
            Upload your first audio recording to get AI-powered transcripts, notes, and quizzes.
          </p>
          <Button asChild className="mt-6">
            <Link to="/upload">
              <Upload className="size-4 mr-1" /> Upload a lecture
            </Link>
          </Button>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-muted-foreground">No lectures match your search.</p>
          <button
            className="text-sm text-primary mt-2 hover:underline"
            onClick={() => { setSearch(""); setStatusFilter("all"); }}
          >
            Clear filters
          </button>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((l) => (
            <Card
              key={l.id}
              className="p-4 flex items-center gap-4 hover:border-primary/50 hover:shadow-sm transition-all group"
            >
              <Link
                to="/lectures/$id"
                params={{ id: l.id }}
                className="flex items-center gap-4 flex-1 min-w-0"
              >
                <div className="size-11 rounded-xl bg-accent grid place-items-center shrink-0 group-hover:bg-primary/10 transition-colors">
                  <FileAudio className="size-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{l.title}</h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                      {new Date(l.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {l.language && (
                      <Badge variant="outline" className="text-xs py-0">
                        {l.language.toUpperCase()}
                      </Badge>
                    )}
                  </div>
                </div>
                <Badge
                  variant={(STATUS_COLORS[l.status] as "default" | "secondary" | "outline" | "destructive") ?? "secondary"}
                  className={l.status === "transcribing" ? "animate-pulse" : ""}
                >
                  {STATUS_LABELS[l.status] ?? l.status}
                </Badge>
                {l.summary && (
                  <Badge variant="outline" className="text-xs hidden sm:flex">
                    <Brain className="size-3 mr-1" /> Notes ready
                  </Badge>
                )}
              </Link>

              {/* Delete button */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    className="ml-2 p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                    title="Delete lecture"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete "{l.title}"?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete the lecture, its transcript, notes, quiz, and the
                      uploaded audio file. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteM.mutate(l.id)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete lecture
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}