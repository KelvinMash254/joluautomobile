import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register({ fullName, email, password });
      navigate("/account", { replace: true });
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Account creation failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Create Account" description="Create a Jolu Automobile account to follow enquiries, quotations, configurations, and booking requests." />
      <Navbar />
      <main className="container mx-auto flex min-h-[78vh] items-center justify-center px-4 py-28">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Customer account</p>
            <CardTitle className="text-3xl">Create your account</CardTitle>
            <CardDescription>Keep your enquiries, quotes, and booking requests together.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" autoComplete="name" minLength={2} maxLength={120} required value={fullName} onChange={(event) => setFullName(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={password} onChange={(event) => setPassword(event.target.value)} />
                <p className="text-xs text-muted-foreground">Use at least 12 characters.</p>
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={submitting}>{submitting ? "Creating account…" : "Create account"}</Button>
              <p className="text-center text-sm text-muted-foreground">
                Already registered? <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
