import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, type Vehicle } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import PageMeta from "@/components/PageMeta";

interface ContactForm {
  name: string;
  email: string;
  phone: string;
  model: string;
  message: string;
}

const initialForm: ContactForm = { name: "", email: "", phone: "", model: "", message: "" };

export default function Contact() {
  const [formData, setFormData] = useState(initialForm);
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  useEffect(() => {
    setFormData((current) => ({
      ...current,
      name: current.name || user?.fullName || "",
      email: current.email || user?.email || "",
      phone: current.phone || user?.phone || "",
    }));
  }, [user]);

  useEffect(() => {
    const vehicleId = searchParams.get("vehicleId");
    if (!vehicleId) return;
    const controller = new AbortController();
    api<{ vehicle: Vehicle }>(`/api/vehicles/${encodeURIComponent(vehicleId)}`, { signal: controller.signal })
      .then(({ vehicle }) => setFormData((current) => ({ ...current, model: vehicle.title })))
      .catch((reason: unknown) => {
        if (!(reason instanceof Error) || reason.name !== "AbortError") {
          setFormError(reason instanceof Error ? reason.message : "The selected vehicle could not be loaded.");
        }
      });
    return () => controller.abort();
  }, [searchParams]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError("");
    setFormSuccess("");
    try {
      const result = await api<{ notificationEmail: string }>("/api/enquiries", {
        method: "POST",
        body: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          subject: formData.model.trim() ? `Vehicle enquiry: ${formData.model.trim()}` : "General enquiry",
          message: formData.message,
        },
      });
      setFormSuccess(result.notificationEmail === "sent"
        ? "Your enquiry has been saved and our team has been notified."
        : "Your enquiry has been saved. Our team can review it in the administration dashboard.");
      setFormData({ ...initialForm, name: user?.fullName ?? "", email: user?.email ?? "", phone: user?.phone ?? "" });
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : "Your enquiry could not be submitted. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    { icon: Phone, title: "Call us", details: "+254 705 038 679", subtext: "+254 743 682 700", href: "tel:+254705038679" },
    { icon: Mail, title: "Email us", details: "info@joluautomobile.com", subtext: "Send a message using the form", href: "mailto:info@joluautomobile.com" },
    { icon: MapPin, title: "Main office - Nairobi", details: "Simba Close, New Garden Estate Rd", subtext: "Thome Estate, Nairobi, Kenya" },
    { icon: MapPin, title: "Regional office - Nakuru", details: "KFA Building, Geoffrey Kamau Ave", subtext: "Next to Rubis Petrol Station, Nakuru" },
    { icon: Clock, title: "Business hours", details: "Mon-Sat: 8am-6pm", subtext: "Sunday: 10am-4pm" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="Contact" description="Contact Jolu Automobile about vehicle availability, quotations, test drives, and car hire." />
      <Navbar />
      <main className="pt-28">
        <section className="container mx-auto px-4 py-10 lg:px-8">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Get in touch</p>
            <h1 className="mt-3 text-4xl font-bold md:text-6xl">Let’s start a conversation</h1>
            <p className="mt-5 text-lg text-muted-foreground">Ask about a vehicle, request a test drive, or contact our team about car hire.</p>
          </div>

          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-2xl">Send an enquiry</CardTitle>
                <CardDescription>Your message is saved securely for our team. We only show success after the request is stored.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="contact-name">Full name *</Label>
                      <Input id="contact-name" autoComplete="name" minLength={2} maxLength={120} required value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contact-email">Email address *</Label>
                      <Input id="contact-email" type="email" autoComplete="email" maxLength={254} required value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contact-phone">Phone number *</Label>
                      <Input id="contact-phone" type="tel" autoComplete="tel" minLength={7} maxLength={32} required value={formData.phone} onChange={(event) => setFormData({ ...formData, phone: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contact-model">Vehicle of interest</Label>
                      <Input id="contact-model" maxLength={150} value={formData.model} onChange={(event) => setFormData({ ...formData, model: event.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-message">How can we help? *</Label>
                    <Textarea id="contact-message" minLength={10} maxLength={5000} rows={5} required value={formData.message} onChange={(event) => setFormData({ ...formData, message: event.target.value })} />
                  </div>
                  {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                  {formSuccess && <p role="status" className="rounded-lg bg-primary/10 p-3 text-sm text-primary">{formSuccess}</p>}
                  <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Saving enquiry…" : "Submit enquiry"}</Button>
                  <p className="text-center text-xs text-muted-foreground">By submitting, you consent to Jolu Automobile using these details to respond to your request.</p>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-4 lg:col-span-2">
              {contactInfo.map((info) => (
                <Card key={info.title}>
                  <CardContent className="flex items-start gap-4 p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <info.icon className="text-primary" size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-bold">{info.title}</h2>
                      {info.href ? <a href={info.href} className="mt-1 block font-medium hover:text-primary">{info.details}</a> : <p className="mt-1 font-medium">{info.details}</p>}
                      <p className="mt-1 text-sm text-muted-foreground">{info.subtext}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-secondary py-14">
          <div className="container mx-auto px-4 text-center lg:px-8">
            <h2 className="text-3xl font-bold">Prefer to visit in person?</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">Our Nairobi office is at Simba Close, Thome Estate.</p>
            <Button asChild className="mt-6">
              <a href="https://www.google.com/maps/search/?api=1&query=Simba+Close%2C+Thome+Estate%2C+Nairobi%2C+Kenya" target="_blank" rel="noreferrer">Open directions</a>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
