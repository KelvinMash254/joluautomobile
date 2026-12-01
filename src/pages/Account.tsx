import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api, type Booking, type Enquiry, type QuoteRequest } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

interface AccountData {
  bookings: Booking[];
  enquiries: Enquiry[];
  quotes: QuoteRequest[];
  configurations: Array<{ id: string; vehicleTitle: string; price: number; currency: string; createdAt: string }>;
}

export default function Account() {
  const { user, refresh } = useAuth();
  const [data, setData] = useState<AccountData | null>(null);
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(user?.fullName ?? "");
    setPhone(user?.phone ?? "");
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      api<{ items: Booking[] }>("/api/me/bookings"),
      api<{ items: Enquiry[] }>("/api/me/enquiries"),
      api<{ items: QuoteRequest[] }>("/api/me/quotes"),
      api<{ items: AccountData["configurations"] }>("/api/me/configurations"),
    ]).then(([bookings, enquiries, quotes, configurations]) => {
      setData({ bookings: bookings.items, enquiries: enquiries.items, quotes: quotes.items, configurations: configurations.items });
      setError("");
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Account activity could not be loaded.");
    }).finally(() => setLoading(false));
  }, [user]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await api("/api/me/profile", { method: "PATCH", body: { fullName, phone } });
      await refresh();
      setMessage("Your profile has been updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Profile update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Customer Account" description="View your Jolu Automobile profile, enquiries, quotations, saved configurations, and booking requests." />
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-28 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Customer account</p>
            <h1 className="mt-2 text-4xl font-bold">Welcome, {user.fullName}</h1>
          </div>
          {(user.role === "admin" || user.role === "manager") && (
            <Button asChild><Link to="/admin">Open administration</Link></Button>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(260px,1fr)_2fr]">
          <Card>
            <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" minLength={2} maxLength={120} required value={fullName} onChange={(event) => setFullName(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={user.email} disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone number</Label>
                  <Input id="phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
                </div>
                {message && <p role="status" className="text-sm text-primary">{message}</p>}
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button className="w-full" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
              </form>
            </CardContent>
          </Card>

          <section className="space-y-6">
            {loading && <div className="h-48 animate-pulse rounded-2xl bg-muted" />}
            {error && <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-destructive">{error}</p>}
            {data && (
              <>
                <ActivityCard title="Rental bookings" empty="You have no rental requests yet.">
                  {data.bookings.map((item) => <ActivityRow key={item.id} title={item.vehicleTitle} detail={`${item.startDate} – ${item.endDate}`} status={item.status} />)}
                </ActivityCard>
                <ActivityCard title="Quotation requests" empty="You have no quotation requests yet.">
                  {data.quotes.map((item) => <ActivityRow key={item.id} title={item.vehicleTitle} detail={new Date(item.createdAt).toLocaleDateString()} status={item.status} />)}
                </ActivityCard>
                <ActivityCard title="Enquiries" empty="You have no enquiries yet.">
                  {data.enquiries.map((item) => <ActivityRow key={item.id} title={item.subject} detail={new Date(item.createdAt).toLocaleDateString()} status={item.status} />)}
                </ActivityCard>
                <ActivityCard title="Saved configurations" empty="You have no saved configurations yet.">
                  {data.configurations.map((item) => <ActivityRow key={item.id} title={item.vehicleTitle} detail={new Intl.NumberFormat("en-KE", { style: "currency", currency: item.currency, maximumFractionDigits: 0 }).format(item.price)} status="saved" />)}
                </ActivityCard>
              </>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function ActivityCard({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const items = children as React.ReactNode[] | React.ReactNode;
  const hasItems = Array.isArray(items) ? items.length > 0 : Boolean(items);
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {hasItems ? items : <p className="text-sm text-muted-foreground">{empty}</p>}
      </CardContent>
    </Card>
  );
}

function ActivityRow({ title, detail, status }: { title: string; detail: string; status: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
      <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium capitalize">{status.replace("_", " ")}</span>
    </div>
  );
}
