import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { GraduationCap } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — SmartLecture AI Pro" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  const signIn = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    navigate({ to: "/dashboard" });
  };

  const signUp = async () => {
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + "/dashboard", data: { full_name: name } },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    
    if (data?.session) {
      toast.success("Account created successfully!");
      navigate({ to: "/dashboard" });
    } else {
      toast.success("Account created — check your email for the confirmation link before signing in.");
      setActiveTab("signin");
    }
  };

  const signInAnonymously = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInAnonymously();
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Logged in as Guest!");
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen grid place-items-center bg-background p-4">
      <Card className="w-full max-w-md p-8">
        <Link to="/" className="flex items-center gap-2 mb-8">
          <div className="size-10 rounded-xl gradient-bg grid place-items-center text-white shadow-sm">
            <GraduationCap className="size-6" />
          </div>
          <span className="font-bold text-xl tracking-tight">SmartLecture AI Pro</span>
        </Link>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="signin">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Sign up</TabsTrigger>
          </TabsList>
          
          <TabsContent value="signin">
            <form onSubmit={(e) => { e.preventDefault(); signIn(); }} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signin-email">Email</Label>
                <Input id="signin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signin-password">Password</Label>
                <Input id="signin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
              </div>
              <Button type="submit" className="w-full mt-2" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>
              <div className="text-center text-sm mt-4">
                <span className="text-muted-foreground">Don't have an account? </span>
                <button type="button" onClick={() => setActiveTab("signup")} className="font-semibold text-primary underline underline-offset-4 hover:text-primary/90 transition-colors">
                  Sign up
                </button>
              </div>
              <div className="text-center text-xs text-muted-foreground mt-4 pt-4 border-t">
                Just testing?{" "}
                <button type="button" onClick={signInAnonymously} className="underline hover:text-foreground transition-colors">
                  Sign in as Guest (Bypass Auth)
                </button>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="signup">
            <form onSubmit={(e) => { e.preventDefault(); signUp(); }} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name">Name</Label>
                <Input id="signup-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="John Doe" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email">Email</Label>
                <Input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input id="signup-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" />
                <p className="text-xs text-muted-foreground mt-1">
                  Must be at least 6 characters. Use letters, numbers & symbols (e.g. <code>Irfana@2026!</code>) to pass database complexity verification.
                </p>
              </div>
              <Button type="submit" className="w-full mt-2" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </Button>
              <div className="text-center text-sm mt-4">
                <span className="text-muted-foreground">Already have an account? </span>
                <button type="button" onClick={() => setActiveTab("signin")} className="font-semibold text-primary underline underline-offset-4 hover:text-primary/90 transition-colors">
                  Sign in
                </button>
              </div>
              <div className="text-center text-xs text-muted-foreground mt-4 pt-4 border-t">
                Just testing?{" "}
                <button type="button" onClick={signInAnonymously} className="underline hover:text-foreground transition-colors">
                  Sign in as Guest (Bypass Auth)
                </button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}