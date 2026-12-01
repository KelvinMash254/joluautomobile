import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, type ListingResponse, type Vehicle } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

const money = (value: number, currency = "KES") => new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
}).format(value);

export default function CarHire() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("vehicleId") ?? "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<ListingResponse>("/api/vehicles?kind=rental&limit=100", { signal: controller.signal })
      .then((result) => {
        setVehicles(result.items);
        const queryId = searchParams.get("vehicleId");
        if (queryId && result.items.some((vehicle) => vehicle.id === queryId)) setSelectedId(queryId);
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Rental inventory could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [searchParams]);

  const selectedVehicle = useMemo(() => vehicles.find((vehicle) => vehicle.id === selectedId) ?? null, [vehicles, selectedId]);

  const chooseVehicle = (vehicle: Vehicle) => {
    setSelectedId(vehicle.id);
    setSearchParams({ vehicleId: vehicle.id });
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Car Hire & Leasing" description="Browse current car hire listings, compare rental rates, and request booking dates from Jolu Automobile." />
      <Navbar />
      <main className="pt-28">
        <section className="bg-gradient-to-b from-secondary to-background py-14 md:py-20">
          <div className="container mx-auto px-4 text-center lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Car hire and leasing</p>
            <h1 className="mx-auto mt-3 max-w-4xl text-4xl font-bold md:text-6xl">The right vehicle for your time on the road</h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">Review current hire vehicles and submit a booking request for your preferred dates.</p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-12 lg:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div><h2 className="text-3xl font-bold">Available hire vehicles</h2><p className="mt-2 text-muted-foreground">Rates and availability are maintained by our team.</p></div>
            {user && <Button variant="outline" asChild><Link to="/account">Track your booking requests</Link></Button>}
          </div>
          {loading && <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-muted" />)}</div>}
          {error && <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-destructive">{error}</p>}
          {!loading && !error && vehicles.length === 0 && (
            <div className="rounded-2xl border border-dashed p-12 text-center">
              <h3 className="text-xl font-semibold">No hire vehicles are currently listed</h3>
              <p className="mt-2 text-muted-foreground">Contact our team to ask about upcoming availability.</p>
              <Button asChild className="mt-5"><Link to="/contact">Contact Jolu Automobile</Link></Button>
            </div>
          )}
          {!loading && !error && vehicles.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => (
                <Card key={vehicle.id} className={`overflow-hidden ${selectedId === vehicle.id ? "ring-2 ring-primary" : ""}`}>
                  <img src={vehicle.images[0]?.url ?? "/placeholder.svg"} alt={vehicle.images[0]?.altText || vehicle.title} className="h-56 w-full object-cover" loading="lazy" />
                  <CardHeader>
                    <CardDescription>{vehicle.year} · {vehicle.bodyType}</CardDescription>
                    <CardTitle>{vehicle.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <dl className="space-y-2 text-sm">
                      {Object.entries(vehicle.rentalRates).map(([period, rate]) => <div key={period} className="flex justify-between"><dt className="capitalize text-muted-foreground">{period}</dt><dd className="font-semibold">{money(rate, vehicle.currency)}</dd></div>)}
                    </dl>
                    <Button className="w-full" variant={selectedId === vehicle.id ? "secondary" : "default"} onClick={() => chooseVehicle(vehicle)}>
                      {selectedId === vehicle.id ? "Selected for booking" : "Request this vehicle"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {selectedVehicle && (
            <BookingForm
              key={selectedVehicle.id}
              vehicle={selectedVehicle}
              user={user}
              onClose={() => {
                setSelectedId("");
                setSearchParams({});
              }}
            />
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

function BookingForm({ vehicle, user, onClose }: { vehicle: Vehicle; user: ReturnType<typeof useAuth>["user"]; onClose: () => void }) {
  const [name, setName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");
    try {
      const result = await api<{ booking: { estimatedTotal: number; currency: string }; notificationEmail: string }>("/api/bookings", {
        method: "POST",
        body: { vehicleId: vehicle.id, name, email, phone, startDate, endDate, notes },
      });
      const estimate = money(result.booking.estimatedTotal, result.booking.currency);
      setMessage(result.notificationEmail === "sent"
        ? `Request saved. Estimated rental total: ${estimate}. Our team was notified.`
        : `Request saved. Estimated rental total: ${estimate}. The team can review it in the administration dashboard.`);
      setStartDate("");
      setEndDate("");
      setNotes("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking request could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto mt-10 max-w-3xl" id="booking-request">
      <CardHeader>
        <CardTitle>Request {vehicle.title}</CardTitle>
        <CardDescription>Your request is subject to confirmation by Jolu Automobile. No payment is taken online.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="booking-name">Full name</Label><Input id="booking-name" required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="booking-email">Email address</Label><Input id="booking-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="booking-phone">Phone number</Label><Input id="booking-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="booking-start">Pick-up date</Label><Input id="booking-start" type="date" min={new Date().toISOString().slice(0, 10)} required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="booking-end">Return date</Label><Input id="booking-end" type="date" min={startDate || new Date().toISOString().slice(0, 10)} required value={endDate} onChange={(event) => setEndDate(event.target.value)} /></div>
          <div className="space-y-2 md:col-span-2"><Label htmlFor="booking-notes">Additional details (optional)</Label><Textarea id="booking-notes" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
          {message && <p role="status" className="text-sm text-primary md:col-span-2">{message}</p>}
          {error && <p role="alert" className="text-sm text-destructive md:col-span-2">{error}</p>}
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <Button disabled={submitting}>{submitting ? "Submitting…" : "Submit booking request"}</Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
