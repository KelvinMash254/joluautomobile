import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { api, type ListingResponse, type Vehicle } from "@/lib/api";
import { Button } from "@/components/ui/button";
import PageMeta from "@/components/PageMeta";

const money = (value: number | null, currency: string) => value === null
  ? "Ask for a quotation"
  : new Intl.NumberFormat("en-KE", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);

export default function Compare() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api<ListingResponse>("/api/vehicles?kind=new&limit=100", { signal: controller.signal }),
      api<ListingResponse>("/api/vehicles?kind=used&limit=100", { signal: controller.signal }),
    ]).then(([newVehicles, usedVehicles]) => {
      const items = [...newVehicles.items, ...usedVehicles.items];
      setVehicles(items);
      const requestedIds = searchParams.getAll("vehicle").concat(searchParams.get("ids")?.split(",") ?? []);
      setSelectedIds([...new Set(requestedIds)].filter((id) => items.some((vehicle) => vehicle.id === id)).slice(0, 3));
    }).catch((reason: unknown) => {
      if (reason instanceof Error && reason.name === "AbortError") return;
      setError(reason instanceof Error ? reason.message : "Comparison data could not be loaded.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [searchParams]);

  const selected = useMemo(() => selectedIds
    .map((id) => vehicles.find((vehicle) => vehicle.id === id))
    .filter((vehicle): vehicle is Vehicle => Boolean(vehicle)), [selectedIds, vehicles]);
  const specificationNames = [...new Set(selected.flatMap((vehicle) => Object.keys(vehicle.specifications)))];

  const toggleVehicle = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((selectedId) => selectedId !== id)
      : selectedIds.length < 3 ? [...selectedIds, id] : selectedIds;
    setSelectedIds(next);
    setSearchParams(next.length ? { ids: next.join(",") } : {});
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Compare Vehicles" description="Compare specifications and prices for currently available Jolu Automobile vehicle listings." />
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-32 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Vehicle comparison</p>
        <h1 className="mt-2 text-4xl font-bold md:text-5xl">Compare available vehicles</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">Select up to three available listings. Comparison details come from current inventory.</p>
        {loading && <div className="mt-8 h-48 animate-pulse rounded-2xl bg-muted" />}
        {error && <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-4 text-destructive">{error}</p>}
        {!loading && !error && (
          <div className="mt-8 grid gap-8 lg:grid-cols-[300px_1fr]">
            <aside className="space-y-3 rounded-2xl border bg-card p-5">
              <h2 className="font-semibold">Select listings ({selected.length}/3)</h2>
              {vehicles.length === 0 && <p className="text-sm text-muted-foreground">There are no published vehicles to compare yet.</p>}
              {vehicles.map((vehicle) => (
                <label key={vehicle.id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                  <input type="checkbox" checked={selectedIds.includes(vehicle.id)} disabled={!selectedIds.includes(vehicle.id) && selectedIds.length >= 3} onChange={() => toggleVehicle(vehicle.id)} className="mt-1 accent-primary" />
                  <span><span className="block font-medium">{vehicle.title}</span><span className="text-xs capitalize text-muted-foreground">{vehicle.kind} · {vehicle.year}</span></span>
                </label>
              ))}
            </aside>
            <section className="min-w-0 overflow-x-auto">
              {selected.length === 0 ? (
                <div className="rounded-2xl border border-dashed p-12 text-center text-muted-foreground">Choose vehicles to start a comparison.</div>
              ) : (
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead><tr><th className="w-40 p-3 text-sm text-muted-foreground">Details</th>{selected.map((vehicle) => <th key={vehicle.id} className="p-3 text-lg font-bold">{vehicle.title}</th>)}</tr></thead>
                  <tbody>
                    <CompareRow label="Year" values={selected.map((vehicle) => String(vehicle.year))} />
                    <CompareRow label="Type" values={selected.map((vehicle) => vehicle.kind)} />
                    <CompareRow label="Body" values={selected.map((vehicle) => vehicle.bodyType)} />
                    <CompareRow label="Price" values={selected.map((vehicle) => money(vehicle.price, vehicle.currency))} />
                    {specificationNames.map((name) => <CompareRow key={name} label={name} values={selected.map((vehicle) => vehicle.specifications[name] ?? "—")} />)}
                    <tr><th className="p-3" /><td colSpan={selected.length} className="p-3"><Button variant="outline" onClick={() => { setSelectedIds([]); setSearchParams({}); }}>Clear comparison</Button></td></tr>
                  </tbody>
                </table>
              )}
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function CompareRow({ label, values }: { label: string; values: string[] }) {
  return <tr className="border-t border-border"><th className="p-3 text-sm font-medium text-muted-foreground">{label}</th>{values.map((value, index) => <td key={`${label}-${index}`} className="p-3 font-medium capitalize">{value}</td>)}</tr>;
}
