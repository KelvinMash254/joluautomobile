import { FormEvent, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
import PageMeta from "@/components/PageMeta";

export default function PasswordReset() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);
    try {
      if (token) {
        const result = await api<{ message: string }>("/api/auth/password-reset/confirm", {
          method: "POST",
          body: { token, password },
        });
        setMessage(result.message);
      } else {
        const result = await api<{ message: string }>("/api/auth/password-reset/request", {
          method: "POST",
          body: { email },
        });
        setMessage(result.message);
      }
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Password reset could not be completed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Password Help" description="Request a secure password reset link for your Jolu Automobile account." />
      <Navbar />
      <main className="container mx-auto flex min-h-[78vh] items-center justify-center px-4 py-28">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Account security</p>
            <CardTitle className="text-3xl">{token ? "Choose a new password" : "Reset your password"}</CardTitle>
            <CardDescription>
              {token ? "Reset links expire after 30 minutes and can only be used once." : "We will email a secure reset link if password recovery is configured."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-5">
              {!token ? (
                <div className="space-y-2">
                  <Label htmlFor="email">Email address</Label>
                  <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="password">New password</Label>
                  <Input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={password} onChange={(event) => setPassword(event.target.value)} />
                </div>
              )}
              {message && <p role="status" className="text-sm text-primary">{message}</p>}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={submitting}>{submitting ? "Please wait…" : token ? "Update password" : "Send reset link"}</Button>
              <p className="text-center text-sm"><Link to="/login" className="text-primary hover:underline">Return to sign in</Link></p>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
