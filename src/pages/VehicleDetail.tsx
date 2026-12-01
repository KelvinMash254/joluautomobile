import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, type Vehicle } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

const money = (value: number, currency: string) => new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
}).format(value);

export default function VehicleDetail() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [message, setMessage] = useState("");
  const [resultMessage, setResultMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    api<{ vehicle: Vehicle }>(`/api/vehicles/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((response) => setVehicle(response.vehicle))
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Vehicle details could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  const submitQuote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!vehicle || !user) return;
    setSubmitting(true);
    setResultMessage("");
    setError("");
    try {
      const result = await api<{ notificationEmail: string }>("/api/quotes", {
        method: "POST",
        body: { vehicleId: vehicle.id, name: user.fullName, email: user.email, phone, message },
      });
      setResultMessage(
        result.notificationEmail === "sent"
          ? "Your quotation request was submitted and the team was notified."
          : "Your quotation request was saved. The team can review it in the administration dashboard.",
      );
      setMessage("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Quotation request could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title={vehicle?.title ?? "Vehicle details"} description={vehicle?.description || "Review vehicle details, specifications, and request information from Jolu Automobile."} />
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-28 lg:px-8">
        {loading && <div className="h-[32rem] animate-pulse rounded-3xl bg-muted" />}
        {error && !vehicle && (
          <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
            <h1 className="text-2xl font-bold">Vehicle unavailable</h1>
            <p className="mt-2 text-muted-foreground">{error}</p>
            <Button asChild className="mt-5"><Link to="/models">Browse available vehicles</Link></Button>
          </div>
        )}
        {!loading && vehicle && (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                {vehicle.kind === "rental" ? "Car hire" : vehicle.kind === "used" ? "Pre-owned vehicle" : "New vehicle"}
              </p>
              <Button variant="outline" asChild><Link to={`/compare?vehicle=${encodeURIComponent(vehicle.id)}`}>Compare vehicle</Link></Button>
            </div>
            <div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
              <section>
                <div className="overflow-hidden rounded-3xl bg-muted">
                  <img
                    src={vehicle.images[0]?.url ?? "/placeholder.svg"}
                    alt={vehicle.images[0]?.altText || vehicle.title}
                    className="h-[22rem] w-full object-cover md:h-[34rem]"
                  />
                </div>
                {vehicle.images.length > 1 && (
                  <div className="mt-3 grid grid-cols-4 gap-3">
                    {vehicle.images.slice(1).map((image) => (
                      <img key={image.id} src={image.url} alt={image.altText || vehicle.title} className="h-24 w-full rounded-xl object-cover" loading="lazy" />
                    ))}
                  </div>
                )}
                <div className="mt-8">
                  <h1 className="text-4xl font-bold">{vehicle.title}</h1>
                  <p className="mt-2 text-muted-foreground">{vehicle.year} · {vehicle.bodyType}</p>
                  {vehicle.description && <p className="mt-5 whitespace-pre-line leading-7 text-muted-foreground">{vehicle.description}</p>}
                </div>
                {Object.keys(vehicle.specifications).length > 0 && (
                  <section className="mt-8">
                    <h2 className="mb-4 text-2xl font-bold">Specifications</h2>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      {Object.entries(vehicle.specifications).map(([name, value]) => (
                        <div key={name} className="flex justify-between gap-4 rounded-xl border bg-card p-4">
                          <dt className="text-muted-foreground">{name}</dt><dd className="text-right font-medium">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
              </section>

              <aside className="space-y-5">
                <Card className="sticky top-24 shadow-lg">
                  <CardHeader>
                    <CardDescription>Current listing</CardDescription>
                    <CardTitle className="text-3xl text-primary">
                      {vehicle.kind === "rental"
                        ? vehicle.rentalRates.daily !== undefined
                          ? `${money(vehicle.rentalRates.daily, vehicle.currency)} / day`
                          : "Request rates"
                        : vehicle.price !== null ? money(vehicle.price, vehicle.currency) : "Request a quote"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    {vehicle.kind === "rental" ? (
                      <>
                        <dl className="space-y-2 text-sm">
                          {Object.entries(vehicle.rentalRates).map(([period, price]) => (
                            <div key={period} className="flex justify-between">
                              <dt className="capitalize text-muted-foreground">{period}</dt><dd className="font-medium">{money(price, vehicle.currency)}</dd>
                            </div>
                          ))}
                        </dl>
                        <Button asChild className="w-full"><Link to={`/car-hire?vehicleId=${encodeURIComponent(vehicle.id)}`}>Request rental dates</Link></Button>
                      </>
                    ) : user ? (
                      <form onSubmit={submitQuote} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone number</Label>
                          <Input id="phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="message">Message (optional)</Label>
                          <Textarea id="message" maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} />
                        </div>
                        {resultMessage && <p role="status" className="text-sm text-primary">{resultMessage}</p>}
                        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                        <Button className="w-full" disabled={submitting}>{submitting ? "Sending request…" : "Request a quotation"}</Button>
                      </form>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">Sign in to request a quotation and track its progress.</p>
                        <Button asChild className="w-full"><Link to={`/login?returnTo=${encodeURIComponent(`/vehicles/${vehicle.id}`)}`}>Sign in to request a quote</Link></Button>
                        <Button variant="outline" asChild className="w-full"><Link to={`/contact?vehicleId=${encodeURIComponent(vehicle.id)}`}>Send a general enquiry</Link></Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </aside>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
