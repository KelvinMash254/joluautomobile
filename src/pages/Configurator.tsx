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

interface ConfigurationOption {
  id: string;
  groupName: string;
  name: string;
  description: string;
  price: number;
}

const money = (value: number, currency = "KES") => new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
}).format(value);

export default function Configurator() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [options, setOptions] = useState<ConfigurationOption[]>([]);
  const [vehicleId, setVehicleId] = useState(searchParams.get("vehicleId") ?? "");
  const [selectedIds, setSelectedIds] = useState<string[]>(searchParams.get("options")?.split(",").filter(Boolean) ?? []);
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPhone(user?.phone ?? "");
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api<ListingResponse>("/api/vehicles?kind=new&limit=100", { signal: controller.signal }),
      api<{ items: ConfigurationOption[] }>("/api/configuration-options", { signal: controller.signal }),
    ]).then(([inventory, availableOptions]) => {
      const configurableVehicles = inventory.items.filter((vehicle) => vehicle.price !== null);
      setVehicles(configurableVehicles);
      setOptions(availableOptions.items);
      const sharedVehicleId = searchParams.get("vehicleId");
      if (sharedVehicleId && configurableVehicles.some((vehicle) => vehicle.id === sharedVehicleId)) setVehicleId(sharedVehicleId);
      const sharedOptions = searchParams.get("options")?.split(",") ?? [];
      setSelectedIds(sharedOptions.filter((id) => availableOptions.items.some((option) => option.id === id)));
    }).catch((reason: unknown) => {
      if (!(reason instanceof Error) || reason.name !== "AbortError") {
        setError(reason instanceof Error ? reason.message : "Configurator data could not be loaded.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [searchParams]);

  const vehicle = vehicles.find((item) => item.id === vehicleId) ?? null;
  const selectedOptions = options.filter((option) => selectedIds.includes(option.id));
  const total = useMemo(
    () => (vehicle?.price ?? 0) + selectedOptions.reduce((sum, option) => sum + option.price, 0),
    [vehicle?.price, selectedOptions],
  );
  const groups = [...new Set(options.map((option) => option.groupName))];

  const changeVehicle = (id: string) => {
    setVehicleId(id);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set("vehicleId", id);
      else next.delete("vehicleId");
      return next;
    });
  };

  const toggleOption = (id: string) => {
    const next = selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id];
    setSelectedIds(next);
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      if (next.length) params.set("options", next.join(","));
      else params.delete("options");
      return params;
    });
  };

  const saveConfiguration = async () => {
    if (!user || !vehicle) return null;
    const result = await api<{ configuration: { id: string } }>("/api/configurations", {
      method: "POST",
      body: { vehicleId: vehicle.id, optionIds: selectedIds },
    });
    return result.configuration.id;
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const id = await saveConfiguration();
      if (id) setNotice(`Configuration saved to your account (${id.slice(0, 8)}).`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Configuration could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !vehicle) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const configurationId = await saveConfiguration();
      if (!configurationId) throw new Error("Sign in to save this configuration first.");
      const result = await api<{ notificationEmail: string }>("/api/quotes", {
        method: "POST",
        body: { configurationId, name: user.fullName, email: user.email, phone, message },
      });
      setNotice(result.notificationEmail === "sent"
        ? "Your configuration and quote request were saved; our team was notified."
        : "Your configuration and quote request were saved. The team can review them in the administration dashboard.");
      setMessage("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Quote request could not be submitted.");
    } finally {
      setSaving(false);
    }
  };

  const shareConfiguration = async () => {
    if (!vehicle) return;
    const url = new URL(window.location.href);
    url.searchParams.set("vehicleId", vehicle.id);
    if (selectedIds.length) url.searchParams.set("options", selectedIds.join(","));
    else url.searchParams.delete("options");
    try {
      await navigator.clipboard.writeText(url.toString());
      setNotice("A link to this configuration was copied.");
      setError("");
    } catch {
      setError("Clipboard access is unavailable. Copy the configuration link from your browser address bar.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Vehicle Configurator" description="Configure a vehicle from Jolu Automobile's available inventory using current options and prices." />
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-28 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Vehicle configurator</p>
          <h1 className="mt-3 text-4xl font-bold md:text-6xl">Build a vehicle from current inventory</h1>
          <p className="mt-4 text-lg text-muted-foreground">Select an available listing and choose from options configured by Jolu Automobile.</p>
        </div>

        {loading && <div className="h-96 animate-pulse rounded-2xl bg-muted" />}
        {error && <p role="alert" className="mb-5 rounded-lg bg-destructive/10 p-4 text-destructive">{error}</p>}
        {!loading && vehicles.length === 0 && (
          <div className="rounded-2xl border border-dashed p-12 text-center">
            <h2 className="text-xl font-semibold">No priced vehicles are available to configure</h2>
            <p className="mt-2 text-muted-foreground">Check back later or ask our team for a quotation.</p>
            <Button asChild className="mt-5"><Link to="/contact">Contact us</Link></Button>
          </div>
        )}
        {!loading && vehicles.length > 0 && (
          <div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
            <section className="space-y-6">
              <Card>
                <CardContent className="p-0">
                  {vehicle ? (
                    <img src={vehicle.images[0]?.url ?? "/placeholder.svg"} alt={vehicle.images[0]?.altText || vehicle.title} className="h-72 w-full rounded-t-xl object-cover md:h-[26rem]" />
                  ) : (
                    <div className="flex h-72 items-center justify-center rounded-t-xl bg-muted text-muted-foreground">Choose a listed vehicle</div>
                  )}
                  <div className="p-5">
                    <Label htmlFor="configuration-vehicle">Vehicle</Label>
                    <select id="configuration-vehicle" value={vehicleId} onChange={(event) => changeVehicle(event.target.value)} className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3">
                      <option value="">Select a vehicle</option>
                      {vehicles.map((item) => <option key={item.id} value={item.id}>{item.title} — {money(item.price ?? 0, item.currency)}</option>)}
                    </select>
                  </div>
                </CardContent>
              </Card>

              {vehicle && (
                <Card>
                  <CardHeader><CardTitle>Available options</CardTitle><CardDescription>Options and prices are managed by Jolu Automobile.</CardDescription></CardHeader>
                  <CardContent className="space-y-7">
                    {groups.length === 0 && <p className="text-sm text-muted-foreground">No configuration options are currently listed.</p>}
                    {groups.map((group) => (
                      <fieldset key={group}>
                        <legend className="mb-3 text-lg font-semibold">{group}</legend>
                        <div className="space-y-3">
                          {options.filter((option) => option.groupName === group).map((option) => (
                            <label key={option.id} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4">
                              <span className="flex items-start gap-3">
                                <input type="checkbox" checked={selectedIds.includes(option.id)} onChange={() => toggleOption(option.id)} className="mt-1 accent-primary" />
                                <span><span className="block font-medium">{option.name}</span>{option.description && <span className="text-sm text-muted-foreground">{option.description}</span>}</span>
                              </span>
                              <span className="shrink-0 text-sm font-semibold">{option.price ? `+${money(option.price, vehicle.currency)}` : "Included"}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                  </CardContent>
                </Card>
              )}
            </section>

            {vehicle && (
              <aside>
                <Card className="sticky top-24">
                  <CardHeader>
                    <CardTitle>Configuration summary</CardTitle>
                    <CardDescription>{vehicle.title}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="flex justify-between gap-3 text-sm"><span className="text-muted-foreground">Base price</span><span>{money(vehicle.price ?? 0, vehicle.currency)}</span></div>
                    {selectedOptions.map((option) => <div key={option.id} className="flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{option.name}</span><span>{money(option.price, vehicle.currency)}</span></div>)}
                    <div className="flex justify-between border-t pt-4 text-lg font-bold"><span>Estimated total</span><span className="text-primary">{money(total, vehicle.currency)}</span></div>
                    {user ? (
                      <>
                        <Button className="w-full" variant="outline" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save configuration"}</Button>
                        <form onSubmit={handleQuote} className="space-y-3">
                          <div className="space-y-2"><Label htmlFor="config-phone">Phone number</Label><Input id="config-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
                          <div className="space-y-2"><Label htmlFor="config-message">Message (optional)</Label><Textarea id="config-message" maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} /></div>
                          <Button className="w-full" disabled={saving}>{saving ? "Submitting…" : "Request a quotation"}</Button>
                        </form>
                      </>
                    ) : (
                      <Button asChild className="w-full"><Link to={`/login?returnTo=${encodeURIComponent(`/configurator?vehicleId=${vehicle.id}`)}`}>Sign in to save and request a quote</Link></Button>
                    )}
                    <Button type="button" className="w-full" variant="ghost" onClick={shareConfiguration}>Share configuration</Button>
                    {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <p className="text-xs text-muted-foreground">The displayed total is an estimate based on current listed prices. A final quotation is subject to confirmation.</p>
                  </CardContent>
                </Card>
              </aside>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
