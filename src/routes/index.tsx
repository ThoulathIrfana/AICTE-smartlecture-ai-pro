import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Mic, Sparkles, ListChecks, FileText, Brain, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SmartLecture AI Pro — Turn lectures into smart study materials" },
      { name: "description", content: "Upload your lectures and get AI-powered transcripts, summaries, quizzes, flashcards, and mind maps in minutes." },
      { property: "og:title", content: "SmartLecture AI Pro" },
      { property: "og:description", content: "Transform lecture recordings into notes, quizzes, and personalized learning experiences." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/20">
      {/* Background blobs for visual interest */}
      <div className="absolute top-0 left-1/4 -z-10 size-[500px] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute top-[400px] right-10 -z-10 size-[400px] rounded-full bg-violet/5 blur-[100px] pointer-events-none" />

      <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="size-9 rounded-lg gradient-bg grid place-items-center text-white shadow-md group-hover:scale-105 transition-transform">
              <GraduationCap className="size-5" />
            </div>
            <span className="font-semibold tracking-tight">SmartLecture AI Pro</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild><Link to="/auth">Sign in</Link></Button>
            <Button asChild className="gradient-bg border-none shadow-md hover:shadow-lg transition-all"><Link to="/auth">Get started</Link></Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-semibold mb-6 shadow-sm border border-accent/20 animate-pulse">
          <Sparkles className="size-3 text-primary" /> AI-powered study companion
        </div>
        <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.05]">
          Transform your lectures into <br />
          <span className="gradient-text">smart notes, quizzes &amp; more</span>
        </h1>
        <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto font-normal">
          Upload any audio lecture recording. SmartLecture AI automatically transcribes it, extracts study points, and formats full interactive quizzes.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button size="lg" asChild className="gradient-bg shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all px-8"><Link to="/auth">Get started free</Link></Button>
          <Button size="lg" variant="outline" asChild className="hover:bg-accent transition-all px-8"><a href="#features">See features</a></Button>
        </div>
      </section>

      {/* Visual Product Showcase */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <div className="relative rounded-2xl border bg-card/60 backdrop-blur shadow-2xl p-6 md:p-8 overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-violet/5 pointer-events-none" />
          
          {/* Top Panel Mockup Header */}
          <div className="flex items-center justify-between border-b pb-4 mb-6">
            <div className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-destructive/80 inline-block" />
              <span className="size-3 rounded-full bg-yellow-500 inline-block" />
              <span className="size-3 rounded-full bg-green-500 inline-block" />
              <span className="text-xs text-muted-foreground ml-2 font-mono">Quantum_Computing_Intro.mp3</span>
            </div>
            <Badge className="bg-green-500/10 text-green-600 border border-green-500/20 font-medium">Transcribed &amp; Analyzed</Badge>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Sidebar navigation mockup */}
            <div className="space-y-2 md:border-r md:pr-6">
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary flex items-center gap-2 text-sm font-semibold">
                <FileText className="size-4" />
                <span>Study Notes</span>
              </div>
              <div className="p-2.5 rounded-lg hover:bg-muted/50 text-muted-foreground flex items-center gap-2 text-sm transition-colors">
                <ListChecks className="size-4" />
                <span>Interactive Quiz</span>
              </div>
              <div className="p-2.5 rounded-lg hover:bg-muted/50 text-muted-foreground flex items-center gap-2 text-sm transition-colors">
                <Brain className="size-4" />
                <span>Concept Explainer</span>
              </div>
            </div>

            {/* Content mockup */}
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" />
                <span>AI Generated Study Notes</span>
              </div>
              <div className="space-y-3 font-sans text-sm leading-relaxed border rounded-xl p-4 bg-muted/30">
                <h4 className="font-bold text-base text-foreground">1. Quantum Superposition</h4>
                <p className="text-muted-foreground text-xs">
                  Unlike classical bits that are strictly 0 or 1, a qubit exists in a superposition state. It can represent 0, 1, or any linear combination of both states simultaneously until measured.
                </p>
                <div className="border-t pt-2 mt-2">
                  <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                    <Zap className="size-3 text-violet" /> Key Takeaway
                  </h4>
                  <p className="text-muted-foreground text-[11px] mt-1">
                    Superposition permits quantum computers to process massive calculations simultaneously, forming the core power of quantum parallelism.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="max-w-6xl mx-auto px-6 pb-24">
        <h2 className="text-3xl font-bold text-center mb-12 tracking-tight">Everything you need to master lectures</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Mic, title: "AI transcription", desc: "Accurate transcripts in English, Hindi, Tamil, Telugu & Malayalam." },
            { icon: FileText, title: "Study notes", desc: "Quick summaries, key concepts, definitions, formulas, and exam points." },
            { icon: ListChecks, title: "Auto quizzes", desc: "MCQs, short and long answers — with instant scoring." },
            { icon: Brain, title: "Concept explainer", desc: "Beginner to advanced explanations for any concept in your lecture." },
            { icon: Sparkles, title: "Mind maps", desc: "Visual maps of topics and how they connect." },
            { icon: Zap, title: "Fast & private", desc: "Your lectures stay yours. Powered by secure and private cloud infrastructure." },
          ].map((f) => (
            <Card key={f.title} className="p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-primary/20 hover:bg-card/90">
              <div className="size-10 rounded-lg bg-accent text-accent-foreground grid place-items-center mb-4 shadow-sm group-hover:scale-105"><f.icon className="size-5 text-primary" /></div>
              <h3 className="font-semibold text-base">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t bg-card/40">
        <div className="max-w-6xl mx-auto px-6 py-8 text-sm text-muted-foreground flex items-center justify-between">
          <span>© {new Date().getFullYear()} SmartLecture AI Pro</span>
          <Link to="/auth" className="hover:text-foreground transition-colors font-medium">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
