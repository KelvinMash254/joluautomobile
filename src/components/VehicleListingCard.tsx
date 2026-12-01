import { ArrowRight, Gauge, Fuel, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { Vehicle } from "@/lib/api";

const money = (value: number, currency = "KES") => new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
}).format(value);

export default function VehicleListingCard({ vehicle }: { vehicle: Vehicle }) {
  const image = vehicle.images[0];
  const highlights = Object.entries(vehicle.specifications).slice(0, 3);

  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/vehicles/${vehicle.id}`} className="block">
        <div className="relative h-56 overflow-hidden bg-muted">
          <img
            src={image?.url ?? "/placeholder.svg"}
            alt={image?.altText || `${vehicle.year} ${vehicle.title}`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-foreground">
            {vehicle.kind === "rental" ? "Car hire" : vehicle.kind === "used" ? "Pre-owned" : "For sale"}
          </span>
        </div>
      </Link>
      <div className="space-y-4 p-5">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{vehicle.year} · {vehicle.bodyType}</p>
          <h2 className="mt-1 text-xl font-bold">{vehicle.title}</h2>
        </div>
        {highlights.length > 0 && (
          <div className="grid grid-cols-3 gap-2 border-y border-border py-3">
            {highlights.map(([name, value], index) => {
              const Icon = [Gauge, Zap, Fuel][index];
              return (
                <div key={name} className="min-w-0 text-center">
                  <Icon className="mx-auto mb-1 text-primary" size={17} aria-hidden="true" />
                  <p className="truncate text-xs font-semibold">{value}</p>
                  <p className="truncate text-xs text-muted-foreground">{name}</p>
                </div>
              );
            })}
          </div>
        )}
        <p className="text-2xl font-bold text-primary">
          {vehicle.kind === "rental"
            ? vehicle.rentalRates.daily !== undefined
              ? `${money(vehicle.rentalRates.daily, vehicle.currency)} / day`
              : "Request rates"
            : vehicle.price !== null
              ? money(vehicle.price, vehicle.currency)
              : "Request a quote"}
        </p>
        <div className="flex gap-2">
          <Button asChild className="flex-1">
            <Link to={`/vehicles/${vehicle.id}`}>
              View details <ArrowRight className="ml-2" size={16} />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/compare?vehicle=${encodeURIComponent(vehicle.id)}`} aria-label={`Compare ${vehicle.title}`}>
              Compare
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
