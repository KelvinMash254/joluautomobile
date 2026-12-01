import { FormEvent, useCallback, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, type Booking, type Enquiry, type ListingResponse, type QuoteRequest, type Vehicle } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

type AdminTab = "overview" | "inventory" | "enquiries" | "bookings" | "quotes" | "options" | "content" | "users";

interface ConfigurationOption {
  id: string;
  groupName: string;
  name: string;
  description: string;
  price: number;
  enabled: number;
}

interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  role: "customer" | "manager" | "admin";
  isActive: number;
  createdAt: string;
}

interface AdminPagination {
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}

type AdminPageKey = "enquiries" | "bookings" | "quotes" | "users";
type AdminPageSettings = Record<AdminPageKey, Pick<AdminPagination, "page" | "pageSize">>;
type AdminPaginationState = Record<AdminPageKey, AdminPagination>;

interface AdminData {
  summary: { vehicles: number; enquiries: number; bookings: number; quotes: number; customers: number };
  recentEnquiries: Enquiry[];
  recentBookings: Booking[];
  vehicles: Vehicle[];
  enquiries: Enquiry[];
  bookings: Booking[];
  quotes: QuoteRequest[];
  pagination: AdminPaginationState;
  options: ConfigurationOption[];
  content: Array<{ content_key: string; content_value: string; updated_at: string }>;
  users: UserRecord[];
}

const tabs: Array<{ id: AdminTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "inventory", label: "Vehicles" },
  { id: "enquiries", label: "Enquiries" },
  { id: "bookings", label: "Bookings" },
  { id: "quotes", label: "Quotes" },
  { id: "options", label: "Configurator" },
  { id: "content", label: "Website content" },
  { id: "users", label: "Users" },
];

const emptySummary = { vehicles: 0, enquiries: 0, bookings: 0, quotes: 0, customers: 0 };
const emptyPagination = { page: 1, pageSize: 25, total: 0, pages: 0 };
const initialPageSettings: AdminPageSettings = {
  enquiries: { page: 1, pageSize: 25 },
  bookings: { page: 1, pageSize: 25 },
  quotes: { page: 1, pageSize: 25 },
  users: { page: 1, pageSize: 25 },
};

export default function Admin() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [pageSettings, setPageSettings] = useState<AdminPageSettings>(initialPageSettings);
  const [data, setData] = useState<AdminData>({
    summary: emptySummary,
    recentEnquiries: [],
    recentBookings: [],
    vehicles: [],
    enquiries: [],
    bookings: [],
    quotes: [],
    pagination: { enquiries: emptyPagination, bookings: emptyPagination, quotes: emptyPagination, users: emptyPagination },
    options: [],
    content: [],
    users: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const pageQuery = (key: AdminPageKey) => {
        const settings = pageSettings[key];
        return `?page=${settings.page}&limit=${settings.pageSize}`;
      };
      const [dashboard, inventory, enquiries, bookings, quotes, options, content, users] = await Promise.all([
        api<{ summary: AdminData["summary"]; recentEnquiries: Enquiry[]; recentBookings: Booking[] }>("/api/admin/dashboard"),
        api<ListingResponse>("/api/admin/vehicles?limit=100"),
        api<{ items: Enquiry[]; pagination: AdminPagination }>(`/api/admin/enquiries${pageQuery("enquiries")}`),
        api<{ items: Booking[]; pagination: AdminPagination }>(`/api/admin/bookings${pageQuery("bookings")}`),
        api<{ items: QuoteRequest[]; pagination: AdminPagination }>(`/api/admin/quotes${pageQuery("quotes")}`),
        api<{ items: ConfigurationOption[] }>("/api/admin/configuration-options"),
        api<{ items: AdminData["content"] }>("/api/admin/content"),
        api<{ items: UserRecord[]; pagination: AdminPagination }>(`/api/admin/users${pageQuery("users")}`),
      ]);
      setData({
        summary: dashboard.summary,
        recentEnquiries: dashboard.recentEnquiries,
        recentBookings: dashboard.recentBookings,
        vehicles: inventory.items,
        enquiries: enquiries.items,
        bookings: bookings.items,
        quotes: quotes.items,
        pagination: {
          enquiries: enquiries.pagination,
          bookings: bookings.pagination,
          quotes: quotes.pagination,
          users: users.pagination,
        },
        options: options.items,
        content: content.items,
        users: users.items,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The administration data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [pageSettings]);

  useEffect(() => { void reload(); }, [reload]);

  const changePage = (key: AdminPageKey, page: number) => {
    setPageSettings((current) => ({ ...current, [key]: { ...current[key], page } }));
  };
  const changePageSize = (key: AdminPageKey, pageSize: number) => {
    setPageSettings((current) => ({ ...current, [key]: { page: 1, pageSize } }));
  };

  const runAction = async (action: () => Promise<unknown>): Promise<boolean> => {
    setError("");
    try {
      await action();
      await reload();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The requested operation could not be completed.");
      return false;
    }
  };

  const updateStatus = (path: string, status: string) => runAction(() => api(path, { method: "PATCH", body: { status } }));
  const canEditUsers = user?.permissions.includes("users:write") ?? false;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Administration" description="Manage Jolu Automobile inventory, customer enquiries, rental bookings, quotation requests, and website content." />
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-28 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Jolu Automobile</p>
            <h1 className="mt-2 text-4xl font-bold md:text-5xl">Administration</h1>
            <p className="mt-2 text-muted-foreground">Manage live inventory, customer requests, bookings, and website content.</p>
          </div>
          <Button variant="outline" onClick={() => void reload()} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</Button>
        </div>

        <div role="tablist" aria-label="Administration sections" className="mb-7 flex gap-2 overflow-x-auto border-b pb-3">
          {tabs.filter((tab) => tab.id !== "users" || canEditUsers || user?.permissions.includes("users:read")).map((tab) => (
            <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${activeTab === tab.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"}`}>
              {tab.label}
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive">{error}</p>}
        {loading && <div className="h-52 animate-pulse rounded-2xl bg-muted" />}
        {!loading && activeTab === "overview" && <Overview summary={data.summary} enquiries={data.recentEnquiries} bookings={data.recentBookings} />}
        {!loading && activeTab === "inventory" && (
          <section className="space-y-6">
            <VehicleCreateForm onCreate={(vehicle) => runAction(() => api("/api/admin/vehicles", { method: "POST", body: vehicle }))} />
            <div className="grid gap-5 xl:grid-cols-2">
              {data.vehicles.map((vehicle) => (
                <VehicleEditor key={vehicle.id} vehicle={vehicle} onSave={(payload) => runAction(() => api(`/api/admin/vehicles/${vehicle.id}`, { method: "PATCH", body: payload }))} onUpload={(form) => runAction(() => api(`/api/admin/vehicles/${vehicle.id}/images`, { method: "POST", body: form }))} onDeleteImage={(imageId) => runAction(() => api(`/api/admin/vehicles/${vehicle.id}/images/${imageId}`, { method: "DELETE" }))} />
              ))}
            </div>
            {data.vehicles.length === 0 && <EmptyPanel title="No vehicles have been added" detail="Add verified inventory above. Listings remain drafts unless you publish them." />}
          </section>
        )}
        {!loading && activeTab === "enquiries" && <EnquiryTable items={data.enquiries} pagination={data.pagination.enquiries} onPageChange={(page) => changePage("enquiries", page)} onPageSizeChange={(pageSize) => changePageSize("enquiries", pageSize)} onStatus={(id, status) => updateStatus(`/api/admin/enquiries/${id}`, status)} />}
        {!loading && activeTab === "bookings" && <BookingTable items={data.bookings} pagination={data.pagination.bookings} onPageChange={(page) => changePage("bookings", page)} onPageSizeChange={(pageSize) => changePageSize("bookings", pageSize)} onStatus={(id, status) => updateStatus(`/api/admin/bookings/${id}`, status)} />}
        {!loading && activeTab === "quotes" && <QuoteTable items={data.quotes} pagination={data.pagination.quotes} onPageChange={(page) => changePage("quotes", page)} onPageSizeChange={(pageSize) => changePageSize("quotes", pageSize)} onStatus={(id, status) => updateStatus(`/api/admin/quotes/${id}`, status)} />}
        {!loading && activeTab === "options" && <OptionManager items={data.options} onChange={runAction} />}
        {!loading && activeTab === "content" && <ContentManager items={data.content} onChange={runAction} />}
        {!loading && activeTab === "users" && <UserManager items={data.users} pagination={data.pagination.users} onPageChange={(page) => changePage("users", page)} onPageSizeChange={(pageSize) => changePageSize("users", pageSize)} canEdit={canEditUsers} currentUserId={user?.id ?? ""} onChange={runAction} />}
      </main>
      <Footer />
    </div>
  );
}

function Overview({ summary, enquiries, bookings }: { summary: AdminData["summary"]; enquiries: Enquiry[]; bookings: Booking[] }) {
  const cards = [
    { label: "Published vehicles", value: summary.vehicles },
    { label: "Open enquiries", value: summary.enquiries },
    { label: "Active hire requests", value: summary.bookings },
    { label: "Open quotations", value: summary.quotes },
    { label: "Customers", value: summary.customers },
  ];
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => <Card key={card.label}><CardContent className="p-5"><p className="text-sm text-muted-foreground">{card.label}</p><p className="mt-2 text-3xl font-bold">{card.value}</p></CardContent></Card>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Recent enquiries</CardTitle></CardHeader><CardContent className="space-y-3">{enquiries.length ? enquiries.map((item) => <div key={item.id} className="border-b pb-3 last:border-0"><p className="font-medium">{item.subject}</p><p className="text-sm text-muted-foreground">{item.name} · {new Date(item.createdAt).toLocaleDateString()}</p></div>) : <p className="text-sm text-muted-foreground">No enquiries received.</p>}</CardContent></Card>
        <Card><CardHeader><CardTitle>Recent rental requests</CardTitle></CardHeader><CardContent className="space-y-3">{bookings.length ? bookings.map((item) => <div key={item.id} className="border-b pb-3 last:border-0"><p className="font-medium">{item.vehicleTitle}</p><p className="text-sm text-muted-foreground">{item.customerName} · {item.startDate} – {item.endDate} · {item.status}</p></div>) : <p className="text-sm text-muted-foreground">No booking requests received.</p>}</CardContent></Card>
      </div>
    </div>
  );
}

function VehicleCreateForm({ onCreate }: { onCreate: (vehicle: Record<string, unknown>) => Promise<boolean> }) {
  const [kind, setKind] = useState<Vehicle["kind"]>("new");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    let specifications: Record<string, string>;
    try {
      specifications = JSON.parse(String(form.get("specifications") || "{}")) as Record<string, string>;
    } catch {
      setError("Specifications must be valid JSON, such as {\"Transmission\":\"Automatic\"}.");
      setSaving(false);
      return;
    }
    const payload: Record<string, unknown> = {
      kind,
      title: form.get("title"),
      make: form.get("make"),
      model: form.get("model"),
      year: Number(form.get("year")),
      bodyType: form.get("bodyType"),
      description: form.get("description"),
      price: form.get("price") ? Number(form.get("price")) : null,
      currency: "KES",
      status: form.get("status"),
      specifications,
    };
    if (kind === "rental") {
      payload.rentalRates = {
        daily: form.get("daily") ? Number(form.get("daily")) : null,
        weekly: form.get("weekly") ? Number(form.get("weekly")) : null,
        monthly: form.get("monthly") ? Number(form.get("monthly")) : null,
      };
    }
    try {
      if (await onCreate(payload)) formElement.reset();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader><CardTitle>Add vehicle listing</CardTitle><CardDescription>Use verified specifications and prices. New listings are drafts until published.</CardDescription></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Listing type"><select name="kind" value={kind} onChange={(event) => setKind(event.target.value as Vehicle["kind"])} className="h-10 rounded-md border bg-background px-3"><option value="new">New</option><option value="used">Used</option><option value="rental">Car hire</option></select></Field>
          <Field label="Display title"><Input name="title" maxLength={150} required placeholder="e.g. model and trim" /></Field>
          <Field label="Make"><Input name="make" maxLength={80} required /></Field>
          <Field label="Model"><Input name="model" maxLength={100} required /></Field>
          <Field label="Year"><Input name="year" type="number" min="1900" max={new Date().getFullYear() + 2} required /></Field>
          <Field label="Body type"><Input name="bodyType" maxLength={80} required placeholder="SUV, sedan…" /></Field>
          <Field label="Price (KES)"><Input name="price" type="number" min="0" step="0.01" placeholder="Leave blank if unpriced" /></Field>
          <Field label="Initial status"><select name="status" className="h-10 rounded-md border bg-background px-3"><option value="draft">Draft</option><option value="available">Published / available</option></select></Field>
          {kind === "rental" && (
            <>
              <Field label="Daily rate (KES)"><Input name="daily" type="number" min="0" step="0.01" /></Field>
              <Field label="Weekly rate (KES)"><Input name="weekly" type="number" min="0" step="0.01" /></Field>
              <Field label="Monthly rate (KES)"><Input name="monthly" type="number" min="0" step="0.01" /></Field>
            </>
          )}
          <Field label="Specifications JSON" wide><Input name="specifications" maxLength={3000} placeholder='{"Transmission":"Automatic","Seats":"5"}' /></Field>
          <Field label="Description" wide><Textarea name="description" maxLength={5000} rows={3} /></Field>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{error}</p>}
          <div className="sm:col-span-2 lg:col-span-4"><Button disabled={saving}>{saving ? "Saving…" : "Add listing"}</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}

function VehicleEditor({ vehicle, onSave, onUpload, onDeleteImage }: {
  vehicle: Vehicle;
  onSave: (payload: Record<string, unknown>) => Promise<boolean>;
  onUpload: (form: FormData) => Promise<boolean>;
  onDeleteImage: (id: string) => Promise<boolean>;
}) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = new FormData(event.currentTarget);
    let specifications: Record<string, string>;
    try {
      specifications = JSON.parse(String(form.get("specifications") || "{}")) as Record<string, string>;
    } catch {
      setError("Specifications must be valid JSON.");
      setSaving(false);
      return;
    }
    const payload: Record<string, unknown> = {
      title: form.get("title"),
      make: form.get("make"),
      model: form.get("model"),
      year: Number(form.get("year")),
      bodyType: form.get("bodyType"),
      description: form.get("description"),
      price: form.get("price") ? Number(form.get("price")) : null,
      status: form.get("status"),
      specifications,
    };
    if (vehicle.kind === "rental") {
      payload.rentalRates = {
        daily: form.get("daily") ? Number(form.get("daily")) : null,
        weekly: form.get("weekly") ? Number(form.get("weekly")) : null,
        monthly: form.get("monthly") ? Number(form.get("monthly")) : null,
      };
    }
    try {
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const image = event.target.files?.[0];
    if (!image) return;
    setError("");
    const form = new FormData();
    form.append("image", image);
    form.append("altText", `${vehicle.year} ${vehicle.title}`);
    try {
      await onUpload(form);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image upload failed.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><CardTitle>{vehicle.title}</CardTitle><CardDescription className="mt-1 capitalize">{vehicle.kind} · {vehicle.status}</CardDescription></div>
          <Button type="button" size="sm" variant="outline" onClick={() => onSave({ ...vehicle, status: "unavailable" })}>Archive</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Title"><Input name="title" defaultValue={vehicle.title} required maxLength={150} /></Field>
          <Field label="Status"><select name="status" defaultValue={vehicle.status} className="h-10 rounded-md border bg-background px-3"><option value="draft">Draft</option><option value="available">Available / published</option><option value="reserved">Reserved</option><option value="sold">Sold</option><option value="unavailable">Unavailable</option></select></Field>
          <Field label="Make"><Input name="make" defaultValue={vehicle.make} required /></Field>
          <Field label="Model"><Input name="model" defaultValue={vehicle.model} required /></Field>
          <Field label="Year"><Input name="year" type="number" defaultValue={vehicle.year} min="1900" max={new Date().getFullYear() + 2} required /></Field>
          <Field label="Body type"><Input name="bodyType" defaultValue={vehicle.bodyType} required /></Field>
          <Field label="Price (KES)"><Input name="price" type="number" min="0" step="0.01" defaultValue={vehicle.price ?? ""} /></Field>
          {vehicle.kind === "rental" && (
            <>
              <Field label="Daily rate"><Input name="daily" type="number" min="0" step="0.01" defaultValue={vehicle.rentalRates.daily ?? ""} /></Field>
              <Field label="Weekly rate"><Input name="weekly" type="number" min="0" step="0.01" defaultValue={vehicle.rentalRates.weekly ?? ""} /></Field>
              <Field label="Monthly rate"><Input name="monthly" type="number" min="0" step="0.01" defaultValue={vehicle.rentalRates.monthly ?? ""} /></Field>
            </>
          )}
          <Field label="Specifications JSON" wide><Textarea name="specifications" rows={3} defaultValue={JSON.stringify(vehicle.specifications, null, 2)} /></Field>
          <Field label="Description" wide><Textarea name="description" rows={3} defaultValue={vehicle.description} maxLength={5000} /></Field>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="sm:col-span-2"><Button disabled={saving}>{saving ? "Saving…" : "Save listing"}</Button></div>
        </form>
        <div className="border-t pt-4">
          <Label htmlFor={`upload-${vehicle.id}`}>Vehicle images (JPEG, PNG, or WebP; max 5 MB)</Label>
          <Input id={`upload-${vehicle.id}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="mt-2" />
          {vehicle.images.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{vehicle.images.map((image) => (
            <div key={image.id} className="relative">
              <img src={image.url} alt={image.altText} className="h-20 w-28 rounded-lg object-cover" />
              <button type="button" onClick={() => onDeleteImage(image.id)} className="absolute -right-2 -top-2 rounded-full bg-destructive px-2 py-1 text-xs text-white" aria-label={`Delete ${image.altText || "vehicle image"}`}>×</button>
            </div>
          ))}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

interface PaginatedListProps {
  pagination: AdminPagination;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

function EnquiryTable({ items, pagination, onPageChange, onPageSizeChange, onStatus }: PaginatedListProps & { items: Enquiry[]; onStatus: (id: string, status: string) => void }) {
  return <section className="space-y-4">{items.length === 0 && <EmptyPanel title="No enquiries received" detail="New customer contact requests will appear here." />}{items.map((item) => (
    <Card key={item.id}><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
      <div><h2 className="font-bold">{item.subject}</h2><p className="mt-1 text-sm text-muted-foreground">{item.name} · {item.email} · {item.phone} · {new Date(item.createdAt).toLocaleString()}</p><p className="mt-3 whitespace-pre-wrap text-sm">{item.message}</p></div>
      <StatusSelect value={item.status} options={["new", "in_progress", "resolved", "closed"]} onChange={(status) => onStatus(item.id, status)} />
    </CardContent></Card>
  ))}<AdminPaginationControls pagination={pagination} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} /></section>;
}

function BookingTable({ items, pagination, onPageChange, onPageSizeChange, onStatus }: PaginatedListProps & { items: Booking[]; onStatus: (id: string, status: string) => void }) {
  return <section className="space-y-4">{items.length === 0 && <EmptyPanel title="No rental requests received" detail="New customer booking requests will appear here." />}{items.map((item) => (
    <Card key={item.id}><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
      <div><h2 className="font-bold">{item.vehicleTitle}</h2><p className="mt-1 text-sm text-muted-foreground">{item.customerName} · {item.email} · {item.phone}</p><p className="mt-2 text-sm">{item.startDate} to {item.endDate} · estimated {new Intl.NumberFormat("en-KE", { style: "currency", currency: item.currency, maximumFractionDigits: 0 }).format(item.total)}</p>{item.notes && <p className="mt-2 text-sm text-muted-foreground">{item.notes}</p>}</div>
      <StatusSelect value={item.status} options={["pending", "confirmed", "rejected", "cancelled", "completed"]} onChange={(status) => onStatus(item.id, status)} />
    </CardContent></Card>
  ))}<AdminPaginationControls pagination={pagination} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} /></section>;
}

function QuoteTable({ items, pagination, onPageChange, onPageSizeChange, onStatus }: PaginatedListProps & { items: QuoteRequest[]; onStatus: (id: string, status: string) => void }) {
  return <section className="space-y-4">{items.length === 0 && <EmptyPanel title="No quotation requests" detail="Customer quote requests will appear here." />}{items.map((item) => (
    <Card key={item.id}><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
      <div><h2 className="font-bold">{item.vehicleTitle}</h2><p className="mt-1 text-sm text-muted-foreground">{item.name} · {item.email} · {item.phone}</p>{item.message && <p className="mt-2 text-sm">{item.message}</p>}<p className="mt-2 text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p></div>
      <StatusSelect value={item.status} options={["new", "in_progress", "quoted", "accepted", "declined", "closed"]} onChange={(status) => onStatus(item.id, status)} />
    </CardContent></Card>
  ))}<AdminPaginationControls pagination={pagination} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} /></section>;
}

function OptionManager({ items, onChange }: { items: ConfigurationOption[]; onChange: (action: () => Promise<unknown>) => Promise<boolean> }) {
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    try {
      const saved = await onChange(() => api("/api/admin/configuration-options", {
        method: "POST",
        body: { groupName: form.get("groupName"), name: form.get("name"), description: form.get("description"), price: Number(form.get("price") || 0) },
      }));
      if (saved) formElement.reset();
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle>Add a configuration option</CardTitle><CardDescription>These prices are stored in the database and applied server-side to saved configurations.</CardDescription></CardHeader><CardContent>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-4">
          <Field label="Group"><Input name="groupName" maxLength={60} required placeholder="Interior, wheels…" /></Field>
          <Field label="Option name"><Input name="name" maxLength={100} required /></Field>
          <Field label="Price (KES)"><Input name="price" type="number" min="0" step="0.01" required /></Field>
          <Field label="Description"><Input name="description" maxLength={500} /></Field>
          <div className="md:col-span-4"><Button disabled={saving}>{saving ? "Saving…" : "Add option"}</Button></div>
        </form>
      </CardContent></Card>
      <div className="grid gap-4 md:grid-cols-2">{items.map((option) => (
        <OptionEditor key={option.id} option={option} onChange={onChange} />
      ))}</div>
      {items.length === 0 && <EmptyPanel title="No options configured" detail="Create options to make them available in the customer configurator." />}
    </div>
  );
}

function OptionEditor({ option, onChange }: { option: ConfigurationOption; onChange: (action: () => Promise<unknown>) => Promise<boolean> }) {
  const [name, setName] = useState(option.name);
  const [groupName, setGroupName] = useState(option.groupName);
  const [description, setDescription] = useState(option.description);
  const [price, setPrice] = useState(String(option.price));
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const saved = await onChange(() => api(`/api/admin/configuration-options/${option.id}`, {
      method: "PATCH",
      body: { name, groupName, description, price: Number(price) },
    }));
    setSaving(false);
    if (!saved) return;
  };

  return (
    <Card>
      <CardContent className="p-5">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required /></Field>
            <Field label="Group"><Input value={groupName} onChange={(event) => setGroupName(event.target.value)} maxLength={60} required /></Field>
            <Field label="Price (KES)"><Input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required /></Field>
            <Field label="Description"><Input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} /></Field>
          </div>
          <div className="flex gap-2">
            <Button disabled={saving}>{saving ? "Saving…" : "Save option"}</Button>
            <Button type="button" variant="outline" onClick={() => void onChange(() => api(`/api/admin/configuration-options/${option.id}`, { method: "PATCH", body: { enabled: !option.enabled } }))}>
              {option.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function ContentManager({ items, onChange }: { items: AdminData["content"]; onChange: (action: () => Promise<unknown>) => Promise<boolean> }) {
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingNew, setSavingNew] = useState(false);
  const save = (key: string, value: string) => onChange(() => api("/api/admin/content", { method: "PUT", body: { content: { [key]: value } } }));
  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle>Editable website content</CardTitle><CardDescription>Values are stored in SQLite and can be consumed by public pages. Keys are stable identifiers such as about_title or about_mission.</CardDescription></CardHeader><CardContent className="space-y-4">
        {items.map((item) => <div key={item.content_key} className="grid gap-3 border-b pb-4 md:grid-cols-[180px_1fr_auto]">
          <Label htmlFor={`content-${item.content_key}`} className="break-all">{item.content_key}</Label>
          <Textarea id={`content-${item.content_key}`} rows={2} maxLength={10000} value={drafts[item.content_key] ?? item.content_value} onChange={(event) => setDrafts({ ...drafts, [item.content_key]: event.target.value })} />
          <Button variant="outline" onClick={() => void save(item.content_key, drafts[item.content_key] ?? item.content_value)}>Save</Button>
        </div>)}
        {items.length === 0 && <p className="text-sm text-muted-foreground">No website content overrides have been added.</p>}
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Add or update a content field</CardTitle></CardHeader><CardContent><form onSubmit={async (event) => { event.preventDefault(); setSavingNew(true); try { if (await save(newKey, newValue)) { setNewKey(""); setNewValue(""); } } finally { setSavingNew(false); } }} className="grid gap-4 md:grid-cols-[1fr_2fr_auto]">
        <div className="space-y-2"><Label htmlFor="content-key">Content key</Label><Input id="content-key" value={newKey} onChange={(event) => setNewKey(event.target.value)} required maxLength={100} /></div>
        <div className="space-y-2"><Label htmlFor="content-value">Content</Label><Textarea id="content-value" value={newValue} onChange={(event) => setNewValue(event.target.value)} maxLength={10000} required /></div>
        <Button className="self-end" disabled={savingNew}>{savingNew ? "Saving…" : "Save content"}</Button>
      </form></CardContent></Card>
    </div>
  );
}

function UserManager({ items, pagination, onPageChange, onPageSizeChange, canEdit, currentUserId, onChange }: PaginatedListProps & { items: UserRecord[]; canEdit: boolean; currentUserId: string; onChange: (action: () => Promise<unknown>) => Promise<boolean> }) {
  return (
    <section className="space-y-4">
      {!canEdit && <p className="rounded-lg bg-secondary p-4 text-sm text-muted-foreground">Your staff role can view users but cannot change roles or account access.</p>}
      {items.map((item) => <Card key={item.id}><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div><p className="font-bold">{item.fullName}</p><p className="text-sm text-muted-foreground">{item.email} · Joined {new Date(item.createdAt).toLocaleDateString()}</p></div>
        {canEdit && item.id !== currentUserId ? (
          <div className="flex flex-wrap gap-2">
            <select value={item.role} onChange={(event) => void onChange(() => api(`/api/admin/users/${item.id}`, { method: "PATCH", body: { role: event.target.value } }))} className="h-10 rounded-md border bg-background px-3">
              <option value="customer">Customer</option><option value="manager">Manager</option><option value="admin">Admin</option>
            </select>
            <Button variant="outline" onClick={() => void onChange(() => api(`/api/admin/users/${item.id}`, { method: "PATCH", body: { isActive: !item.isActive } }))}>{item.isActive ? "Deactivate" : "Reactivate"}</Button>
          </div>
        ) : <span className="rounded-full bg-secondary px-3 py-1 text-sm capitalize">{item.role}{item.isActive ? "" : " · inactive"}</span>}
      </CardContent></Card>)}
      {items.length === 0 && <EmptyPanel title="No customer accounts" detail="Registered customer accounts will appear here." />}
      <AdminPaginationControls pagination={pagination} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
    </section>
  );
}

function AdminPaginationControls({ pagination, onPageChange, onPageSizeChange }: PaginatedListProps) {
  const firstItem = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const lastItem = Math.min(pagination.page * pagination.pageSize, pagination.total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {firstItem}–{lastItem} of {pagination.total} · Page {pagination.pages === 0 ? 0 : pagination.page} of {pagination.pages}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={`page-size-${pagination.pageSize}-${pagination.total}`} className="text-sm text-muted-foreground">Rows per page</Label>
        <select
          id={`page-size-${pagination.pageSize}-${pagination.total}`}
          value={pagination.pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
        <Button type="button" variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)}>Previous</Button>
        <Button type="button" variant="outline" size="sm" disabled={pagination.page >= pagination.pages} onClick={() => onPageChange(pagination.page + 1)}>Next</Button>
      </div>
    </div>
  );
}

function StatusSelect({ value, options, onChange }: { value: string; options: string[]; onChange: (status: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Status</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 rounded-md border bg-background px-3 capitalize">
        {options.map((option) => <option key={option} value={option}>{option.replace("_", " ")}</option>)}
      </select>
    </label>
  );
}

function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <div className={`space-y-2 ${wide ? "sm:col-span-2 lg:col-span-4" : ""}`}><Label>{label}</Label>{children}</div>;
}

function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <Card><CardContent className="p-8 text-center"><h2 className="font-semibold">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{detail}</p></CardContent></Card>;
}
