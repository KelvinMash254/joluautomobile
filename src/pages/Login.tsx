import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

function safeReturnPath(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : null;
}

export default function Login() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const signedInUser = await signIn({ email, password });
      const returnPath = safeReturnPath(params.get("returnTo"));
      navigate(returnPath ?? (signedInUser.role === "admin" || signedInUser.role === "manager" ? "/admin" : "/account"), { replace: true });
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Sign In" description="Sign in to your Jolu Automobile customer account." />
      <Navbar />
      <main className="container mx-auto flex min-h-[78vh] items-center justify-center px-4 py-28">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Welcome back</p>
            <CardTitle className="text-3xl">Sign in</CardTitle>
            <CardDescription>Access your enquiries, quotations, bookings, and saved configurations.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</Button>
              <div className="flex flex-wrap justify-between gap-3 text-sm">
                <Link to="/password-reset" className="text-primary hover:underline">Forgot password?</Link>
                <Link to="/register" className="text-primary hover:underline">Create an account</Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
