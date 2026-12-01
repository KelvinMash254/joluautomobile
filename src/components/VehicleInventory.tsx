import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, type ListingResponse } from "@/lib/api";
import VehicleListingCard from "@/components/VehicleListingCard";
import PageMeta from "@/components/PageMeta";

interface VehicleInventoryProps {
  kind: "new" | "used";
  eyebrow: string;
  title: string;
  description: string;
}

export default function VehicleInventory({ kind, eyebrow, title, description }: VehicleInventoryProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [make, setMake] = useState(searchParams.get("make") ?? searchParams.get("brand") ?? "");
  const [bodyType, setBodyType] = useState(searchParams.get("bodyType") ?? searchParams.get("type") ?? "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");
  const [result, setResult] = useState<ListingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearch(searchParams.get("q") ?? "");
    setMake(searchParams.get("make") ?? searchParams.get("brand") ?? "");
    setBodyType(searchParams.get("bodyType") ?? searchParams.get("type") ?? "");
    setMinPrice(searchParams.get("minPrice") ?? "");
    setMaxPrice(searchParams.get("maxPrice") ?? "");
    setSort(searchParams.get("sort") ?? "newest");
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(searchParams);
    params.set("kind", kind);
    setLoading(true);
    setError("");
    api<ListingResponse>(`/api/vehicles?${params.toString()}`, { signal: controller.signal })
      .then(setResult)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Vehicle inventory could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, searchParams]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    params.set("kind", kind);
    if (search.trim()) params.set("q", search.trim());
    if (make.trim()) params.set("make", make.trim());
    if (bodyType) params.set("bodyType", bodyType);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    params.set("sort", sort);
    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearch("");
    setMake("");
    setBodyType("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setSearchParams({ kind });
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title={title} description={description} />
      <Navbar />
      <main className="pt-28">
        <section className="bg-gradient-to-b from-secondary to-background py-14 md:py-20">
          <div className="container mx-auto px-4 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold md:text-6xl">{title}</h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{description}</p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-10 lg:px-8">
          <form onSubmit={applyFilters} className="mb-8 grid gap-3 rounded-2xl border bg-card p-4 md:grid-cols-2 lg:grid-cols-6">
            <label className="relative lg:col-span-2">
              <span className="sr-only">Search vehicles</span>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search make or model" className="pl-10" />
            </label>
            <label>
              <span className="sr-only">Make</span>
              <Input value={make} onChange={(event) => setMake(event.target.value)} placeholder="Make / brand" />
            </label>
            <label>
              <span className="sr-only">Body type</span>
              <select value={bodyType} onChange={(event) => setBodyType(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">All body types</option>
                {["Sedan", "SUV", "Coupe", "Cabriolet", "Pickup", "Van", "Hatchback", "Wagon"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort vehicles</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="newest">Newest first</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="year_desc">Newest model year</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2 lg:col-span-2">
              <label>
                <span className="sr-only">Minimum price</span>
                <Input type="number" min="0" step="0.01" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="Min KSh" />
              </label>
              <label>
                <span className="sr-only">Maximum price</span>
                <Input type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Max KSh" />
              </label>
            </div>
            <Button type="submit" className="gap-2">
              <SlidersHorizontal size={16} /> Apply filters
            </Button>
            <Button type="button" variant="outline" onClick={resetFilters}>Clear</Button>
          </form>

          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {loading ? "Loading available vehicles…" : `${result?.pagination.total ?? 0} available vehicles`}
            </p>
            <Link to="/contact" className="text-sm font-medium text-primary hover:underline">Can’t find what you need?</Link>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-destructive">
              {error}
              <Button variant="outline" className="ml-4" onClick={() => setSearchParams(new URLSearchParams(searchParams))}>Retry</Button>
            </div>
          )}
          {loading && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-muted" />)}</div>}
          {!loading && !error && result?.items.length === 0 && (
            <div className="rounded-2xl border border-dashed p-12 text-center">
              <h2 className="text-xl font-semibold">No vehicles match these filters</h2>
              <p className="mt-2 text-muted-foreground">Inventory changes regularly. Clear the filters or contact our team for assistance.</p>
              <Button className="mt-5" variant="outline" onClick={resetFilters}>Clear filters</Button>
            </div>
          )}
          {!loading && !error && (result?.items.length ?? 0) > 0 && (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {result?.items.map((vehicle) => <VehicleListingCard key={vehicle.id} vehicle={vehicle} />)}
              </div>
              {(result?.pagination.pages ?? 0) > 1 && (
                <nav aria-label="Vehicle pages" className="mt-8 flex items-center justify-center gap-4">
                  <Button
                    variant="outline"
                    disabled={(result?.pagination.page ?? 1) <= 1}
                    onClick={() => {
                      const params = new URLSearchParams(searchParams);
                      params.set("page", String((result?.pagination.page ?? 1) - 1));
                      setSearchParams(params);
                    }}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {result?.pagination.page} of {result?.pagination.pages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={(result?.pagination.page ?? 1) >= (result?.pagination.pages ?? 1)}
                    onClick={() => {
                      const params = new URLSearchParams(searchParams);
                      params.set("page", String((result?.pagination.page ?? 1) + 1));
                      setSearchParams(params);
                    }}
                  >
                    Next
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
