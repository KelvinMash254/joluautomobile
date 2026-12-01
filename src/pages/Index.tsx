import { useEffect, useState } from "react";
import { ArrowRight, CarFront, ShieldCheck, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import VehicleSearch from "@/components/VehicleSearch";
import VehicleListingCard from "@/components/VehicleListingCard";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { api, type ListingResponse, type Vehicle } from "@/lib/api";
import PageMeta from "@/components/PageMeta";

const services = [
  {
    icon: CarFront,
    title: "Current inventory",
    description: "Browse new and pre-owned vehicles that are published in the Jolu Automobile inventory.",
    href: "/models",
    action: "Browse vehicles",
  },
  {
    icon: WalletCards,
    title: "Car hire",
    description: "Review available hire vehicles, rental rates, and submit a request for your dates.",
    href: "/car-hire",
    action: "View hire options",
  },
  {
    icon: ShieldCheck,
    title: "Personal assistance",
    description: "Send a vehicle enquiry or request a quotation from the Jolu Automobile team.",
    href: "/contact",
    action: "Contact us",
  },
];

export default function Index() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<ListingResponse>("/api/vehicles?limit=3&sort=newest", { signal: controller.signal })
      .then((result) => setVehicles(result.items))
      .catch((reason: unknown) => {
        if (!(reason instanceof Error) || reason.name !== "AbortError") {
          setError(reason instanceof Error ? reason.message : "Featured inventory could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Vehicles, Car Hire & Leasing in Kenya" description="Browse available vehicles, used cars, and car hire services from Jolu Automobile in Kenya." />
      <Navbar />
      <Hero />
      <VehicleSearch />

      <section className="container mx-auto px-4 py-16 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Current inventory</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Featured vehicles</h2>
          </div>
          <Button variant="outline" asChild><Link to="/models">Browse all listings <ArrowRight className="ml-2" size={16} /></Link></Button>
        </div>
        {loading && <div className="grid gap-6 md:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-muted" />)}</div>}
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-destructive">{error}</p>}
        {!loading && !error && vehicles.length === 0 && (
          <div className="rounded-2xl border border-dashed p-10 text-center">
            <h3 className="text-xl font-semibold">Inventory is being updated</h3>
            <p className="mt-2 text-muted-foreground">Contact our team for current availability or check back soon.</p>
            <Button asChild className="mt-5"><Link to="/contact">Make an enquiry</Link></Button>
          </div>
        )}
        {!loading && !error && vehicles.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((vehicle) => <VehicleListingCard key={vehicle.id} vehicle={vehicle} />)}
          </div>
        )}
      </section>

      <section className="bg-secondary py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">How we can help</p>
            <h2 className="mt-2 text-3xl font-bold text-secondary-foreground md:text-4xl">Straightforward automotive services</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {services.map((service) => (
              <article key={service.title} className="rounded-2xl border border-border/50 bg-background p-6">
                <service.icon className="text-primary" size={28} aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold">{service.title}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{service.description}</p>
                <Link to={service.href} className="mt-5 inline-flex items-center font-semibold text-primary hover:underline">
                  {service.action}<ArrowRight className="ml-2" size={16} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16 text-center lg:px-8">
        <h2 className="text-3xl font-bold">Talk to Jolu Automobile</h2>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">Send your requirements and our team will follow up using the contact details you provide.</p>
        <Button size="lg" asChild className="mt-6"><Link to="/contact">Contact our team</Link></Button>
      </section>
      <Footer />
    </div>
  );
}
