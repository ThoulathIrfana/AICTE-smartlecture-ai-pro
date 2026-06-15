import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLecture, summarizeLecture, generateQuiz, deleteLecture, renameLecture, type Quiz } from "@/lib/lectures.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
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
import { useState } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  ListChecks,
  FileText,
  CheckCircle2,
  XCircle,
  Loader2,
  Copy,
  Trash2,
  ArrowLeft,
  Brain,
  Pencil,
  Download,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/lectures/$id")({
  component: LectureView,
});

const STATUS_COLORS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  uploaded: "secondary",
  transcribing: "outline",
  transcribed: "default",
  summarized: "default",
};

function LectureView() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getFn = useServerFn(getLecture);
  const sumFn = useServerFn(summarizeLecture);
  const quizFn = useServerFn(generateQuiz);
  const deleteFn = useServerFn(deleteLecture);
  const renameFn = useServerFn(renameLecture);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitleVal, setEditTitleVal] = useState("");

  const { data: lec, isLoading } = useQuery({
    queryKey: ["lecture", id],
    queryFn: () => getFn({ data: { id } }),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "transcribing" || status === "uploaded") return 4000;
      return false;
    },
  });

  const summarize = useMutation({
    mutationFn: () => sumFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Study notes ready!");
      qc.invalidateQueries({ queryKey: ["lecture", id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const makeQuiz = useMutation({
    mutationFn: () => quizFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Quiz generated!");
      qc.invalidateQueries({ queryKey: ["lecture", id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const deleteM = useMutation({
    mutationFn: () => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Lecture deleted");
      navigate({ to: "/dashboard", replace: true });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Delete failed"),
  });

  const renameM = useMutation({
    mutationFn: (newTitle: string) => renameFn({ data: { id, title: newTitle } }),
    onSuccess: () => {
      toast.success("Lecture renamed");
      qc.invalidateQueries({ queryKey: ["lecture", id] });
      setIsEditingTitle(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Rename failed"),
  });

  const copyTranscript = () => {
    if (!lec?.transcript) return;
    navigator.clipboard.writeText(lec.transcript);
    toast.success("Transcript copied to clipboard");
  };

  const downloadTranscript = () => {
    if (!lec?.transcript) return;
    const blob = new Blob([lec.transcript], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${lec.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_transcript.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadNotes = () => {
    if (!lec?.summary) return;
    const blob = new Blob([lec.summary], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${lec.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_study_notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading || !lec) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const wordCount = lec.transcript ? lec.transcript.trim().split(/\s+/).length : 0;
  const readingMins = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back + Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <button
            onClick={() => navigate({ to: "/dashboard" })}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to lectures
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={STATUS_COLORS[lec.status] ?? "secondary"}>{lec.status}</Badge>
            <Badge variant="outline">{lec.language?.toUpperCase()}</Badge>
            {wordCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {wordCount.toLocaleString()} words · ~{readingMins} min read
              </Badge>
            )}
          </div>
          {isEditingTitle ? (
            <div className="flex items-center gap-2 mt-2 max-w-xl">
              <input
                type="text"
                value={editTitleVal}
                onChange={(e) => setEditTitleVal(e.target.value)}
                className="flex-1 bg-background border px-3 py-1 rounded-lg text-2xl font-bold tracking-tight outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") renameM.mutate(editTitleVal);
                  if (e.key === "Escape") setIsEditingTitle(false);
                }}
              />
              <Button size="sm" onClick={() => renameM.mutate(editTitleVal)} disabled={renameM.isPending}>
                {renameM.isPending ? "Saving..." : "Save"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setIsEditingTitle(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 group mt-2">
              <h1 className="text-3xl font-bold tracking-tight">{lec.title}</h1>
              <button
                onClick={() => {
                  setEditTitleVal(lec.title);
                  setIsEditingTitle(true);
                }}
                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                title="Rename lecture"
              >
                <Pencil className="size-4" />
              </button>
            </div>
          )}
          <p className="text-sm text-muted-foreground mt-1">
            Created {new Date(lec.created_at).toLocaleDateString("en-US", {
              weekday: "short",
              month: "long",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        {/* Delete button */}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0">
              <Trash2 className="size-4 mr-1" /> Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete "{lec.title}"?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the lecture, its transcript, study notes, quiz, and the
                uploaded audio file. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteM.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={deleteM.isPending}
              >
                {deleteM.isPending ? "Deleting…" : "Delete lecture"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Tabs defaultValue="transcript">
        <TabsList className="mb-1">
          <TabsTrigger value="transcript">
            <FileText className="size-4 mr-1.5" /> Transcript
          </TabsTrigger>
          <TabsTrigger value="summary">
            <Brain className="size-4 mr-1.5" /> Study Notes
            {lec.summary && <span className="ml-1.5 size-2 rounded-full bg-green-500 inline-block" />}
          </TabsTrigger>
          <TabsTrigger value="quiz">
            <ListChecks className="size-4 mr-1.5" /> Quiz
            {lec.quiz && <span className="ml-1.5 size-2 rounded-full bg-green-500 inline-block" />}
          </TabsTrigger>
        </TabsList>

        {/* Transcript Tab */}
        <TabsContent value="transcript">
          <Card className="p-6">
            {(lec.status === "transcribing" || lec.status === "uploaded") && !lec.transcript ? (
              <div className="flex flex-col items-center gap-4 py-12 text-center">
                <div className="relative">
                  <div className="size-16 rounded-full gradient-bg opacity-20 absolute inset-0 animate-ping" />
                  <div className="size-16 rounded-full gradient-bg grid place-items-center text-white relative">
                    <Loader2 className="size-7 animate-spin" />
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-lg">AI transcription in progress…</p>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    This can take 30–90 seconds. The page updates automatically when ready.
                  </p>
                </div>
              </div>
            ) : lec.transcript ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {wordCount.toLocaleString()} words · ~{readingMins} min read
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={copyTranscript}>
                      <Copy className="size-3.5 mr-1.5" /> Copy
                    </Button>
                    <Button variant="outline" size="sm" onClick={downloadTranscript}>
                      <Download className="size-3.5 mr-1.5" /> Download
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg p-4 bg-muted/30 max-h-[60vh] overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{lec.transcript}</pre>
                </div>
              </div>
            ) : (
              <div className="text-center py-10">
                <p className="text-muted-foreground">No transcript yet.</p>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Study Notes Tab */}
        <TabsContent value="summary">
          <Card className="p-6 space-y-4">
            {lec.summary ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground font-medium flex items-center gap-1.5">
                    <Sparkles className="size-4 text-primary" /> AI-generated study notes
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={downloadNotes}>
                      <Download className="size-3.5 mr-1.5" /> Download
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => summarize.mutate()} disabled={summarize.isPending}>
                      {summarize.isPending ? (
                        <><Loader2 className="size-3.5 animate-spin mr-1.5" /> Regenerating…</>
                      ) : (
                        "Regenerate"
                      )}
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg p-4 bg-muted/30 max-h-[60vh] overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{lec.summary}</pre>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="size-14 rounded-2xl gradient-bg grid place-items-center text-white mx-auto mb-4">
                  <Brain className="size-7" />
                </div>
                <h3 className="font-semibold text-lg">Generate Study Notes</h3>
                <p className="text-muted-foreground mt-2 max-w-sm mx-auto text-sm">
                  Get a structured summary with key concepts, definitions, formulas, and exam points.
                </p>
                <Button
                  className="mt-6"
                  onClick={() => summarize.mutate()}
                  disabled={summarize.isPending || !lec.transcript}
                >
                  {summarize.isPending ? (
                    <><Loader2 className="size-4 animate-spin mr-2" /> Generating notes…</>
                  ) : (
                    <><Sparkles className="size-4 mr-2" /> Generate study notes</>
                  )}
                </Button>
                {!lec.transcript && (
                  <p className="text-xs text-muted-foreground mt-3">Transcribe the lecture first.</p>
                )}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Quiz Tab */}
        <TabsContent value="quiz">
          <Card className="p-6">
            {lec.quiz ? (
              <QuizView quiz={lec.quiz as unknown as Quiz} onRegen={() => makeQuiz.mutate()} regenerating={makeQuiz.isPending} />
            ) : (
              <div className="text-center py-12">
                <div className="size-14 rounded-2xl gradient-bg grid place-items-center text-white mx-auto mb-4">
                  <ListChecks className="size-7" />
                </div>
                <h3 className="font-semibold text-lg">Generate a Quiz</h3>
                <p className="text-muted-foreground mt-2 max-w-sm mx-auto text-sm">
                  Create MCQs, short-answer, and long-answer questions from your lecture.
                </p>
                <Button
                  className="mt-6"
                  onClick={() => makeQuiz.mutate()}
                  disabled={makeQuiz.isPending || !lec.transcript}
                >
                  {makeQuiz.isPending ? (
                    <><Loader2 className="size-4 animate-spin mr-2" /> Generating quiz…</>
                  ) : (
                    <><ListChecks className="size-4 mr-2" /> Generate quiz</>
                  )}
                </Button>
                {!lec.transcript && (
                  <p className="text-xs text-muted-foreground mt-3">Transcribe the lecture first.</p>
                )}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function QuizView({ quiz, onRegen, regenerating }: { quiz: Quiz; onRegen: () => void; regenerating: boolean }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const score = quiz.mcqs.reduce((acc, q, i) => acc + (answers[i] === q.answerIndex ? 1 : 0), 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">Practice Quiz</h3>
          <p className="text-sm text-muted-foreground">{quiz.mcqs.length} MCQ · {quiz.short.length} short · {quiz.long.length} long</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRegen} disabled={regenerating}>
          {regenerating ? <><Loader2 className="size-3.5 animate-spin mr-1" />Regenerating…</> : "Regenerate"}
        </Button>
      </div>

      {/* Score banner */}
      {submitted && (
        <Card className="p-4 bg-primary/5 border-primary/20 flex items-center gap-3">
          <div className={`size-10 rounded-xl grid place-items-center ${score >= quiz.mcqs.length * 0.7 ? "bg-green-500/20 text-green-600" : "bg-amber-500/20 text-amber-600"}`}>
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <p className="font-semibold">Score: {score} / {quiz.mcqs.length} ({Math.round((score / quiz.mcqs.length) * 100)}%)</p>
            <p className="text-sm text-muted-foreground">{score >= quiz.mcqs.length * 0.7 ? "Great job! 🎉" : "Keep practising!"}</p>
          </div>
        </Card>
      )}

      {/* MCQs */}
      <section className="space-y-6">
        <h4 className="font-semibold border-b pb-2">Multiple Choice Questions</h4>
        {quiz.mcqs.map((q, i) => (
          <div key={i} className="space-y-3">
            <p className="font-medium text-sm">
              <span className="inline-flex size-6 rounded-full bg-primary/10 text-primary items-center justify-center text-xs font-bold mr-2">{i + 1}</span>
              {q.question}
            </p>
            <div className="grid gap-2 pl-8">
              {q.options.map((opt, j) => {
                const chosen = answers[i] === j;
                const correct = submitted && j === q.answerIndex;
                const wrong = submitted && chosen && j !== q.answerIndex;
                return (
                  <button
                    key={j}
                    onClick={() => !submitted && setAnswers((a) => ({ ...a, [i]: j }))}
                    className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-all ${
                      correct
                        ? "border-green-500 bg-green-500/10 text-green-700 dark:text-green-400"
                        : wrong
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : chosen
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {correct && <CheckCircle2 className="size-4 text-green-600 shrink-0" />}
                      {wrong && <XCircle className="size-4 text-destructive shrink-0" />}
                      {opt}
                    </span>
                  </button>
                );
              })}
            </div>
            {submitted && (
              <p className="pl-8 text-xs text-muted-foreground bg-accent/50 rounded-lg px-3 py-2">
                💡 {q.explanation}
              </p>
            )}
          </div>
        ))}
      </section>

      {/* Submit */}
      {!submitted && (
        <Button
          onClick={() => setSubmitted(true)}
          disabled={Object.keys(answers).length < quiz.mcqs.length}
          className="w-full"
        >
          Submit answers ({Object.keys(answers).length}/{quiz.mcqs.length} answered)
        </Button>
      )}

      {/* Short answers */}
      <section className="space-y-4 pt-4 border-t">
        <h4 className="font-semibold">Short Answer Questions</h4>
        <ol className="space-y-4 list-none">
          {quiz.short.map((q, i) => (
            <li key={i} className="space-y-1">
              <p className="font-medium text-sm">
                <span className="inline-flex size-5 rounded-full bg-accent text-accent-foreground items-center justify-center text-xs font-bold mr-2">{i + 1}</span>
                {q.question}
              </p>
              <p className="text-sm text-muted-foreground pl-7 bg-accent/50 rounded-lg px-3 py-2">
                ✅ {q.answer}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Long answers */}
      <section className="space-y-4 pt-4 border-t">
        <h4 className="font-semibold">Long Answer Questions</h4>
        <ol className="space-y-4 list-none">
          {quiz.long.map((q, i) => (
            <li key={i} className="space-y-1">
              <p className="font-medium text-sm">
                <span className="inline-flex size-5 rounded-full bg-accent text-accent-foreground items-center justify-center text-xs font-bold mr-2">{i + 1}</span>
                {q.question}
              </p>
              <p className="text-sm text-muted-foreground pl-7 bg-accent/50 rounded-lg px-3 py-2 leading-relaxed">
                {q.answer}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}