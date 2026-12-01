import { useEffect, useState } from "react";
import { Award, Eye, Target, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import heroImage from "@/assets/hero-car.jpg";
import PageMeta from "@/components/PageMeta";

const values = [
  { icon: Target, title: "Clear information", description: "Vehicle details, listed prices, and rental rates are shown for customers to review." },
  { icon: Eye, title: "Straightforward service", description: "Customers can send enquiries and follow their requests through an account." },
  { icon: Award, title: "Customer support", description: "Our team can assist with vehicle enquiries, quotations, and car hire requests." },
  { icon: Users, title: "Built around your needs", description: "Share your requirements so the team can respond with relevant information." },
];

export default function About() {
  const [content, setContent] = useState<Record<string, string>>({});
  const [contentError, setContentError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<{ content: Record<string, string> }>("/api/content", { signal: controller.signal })
      .then((result) => setContent(result.content))
      .catch((reason: unknown) => {
        if (!(reason instanceof Error) || reason.name !== "AbortError") {
          setContentError(reason instanceof Error ? reason.message : "Editable company information could not be loaded.");
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title="About" description={content.about_intro || "Learn about Jolu Automobile's vehicle and car hire services in Kenya."} />
      <Navbar />
      <main className="pt-20">
        <section className="relative min-h-[55vh] overflow-hidden">
          <img src={heroImage} alt="Jolu Automobile vehicle" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/20" />
          <div className="container relative mx-auto flex min-h-[55vh] items-center px-4 py-16 lg:px-8">
            <div className="max-w-3xl text-white">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary">About Jolu</p>
              <h1 className="mt-3 text-4xl font-bold md:text-6xl">{content.about_title || "Jolu Automobile in Kenya"}</h1>
              <p className="mt-5 text-lg leading-7 text-white/85">
                {content.about_intro || "Jolu Automobile offers vehicle sales, pre-owned listings, and car hire services. Contact our team for current availability and quotations."}
              </p>
            </div>
          </div>
        </section>

        <section className="container mx-auto grid gap-10 px-4 py-16 md:grid-cols-2 lg:px-8">
          <div>
            <h2 className="text-3xl font-bold">Our mission</h2>
            <p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground">
              {content.about_mission || "To help customers find and enquire about vehicles and car hire services with clear information and responsive support."}
            </p>
          </div>
          <div>
            <h2 className="text-3xl font-bold">Our vision</h2>
            <p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground">
              {content.about_vision || "To make vehicle discovery and customer service straightforward for communities across Kenya."}
            </p>
          </div>
        </section>

        <section className="bg-secondary py-16">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary">Our approach</p>
              <h2 className="mt-2 text-4xl font-bold text-secondary-foreground">Service built on clear communication</h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {values.map((value) => (
                <article key={value.title} className="rounded-2xl bg-background p-6">
                  <value.icon className="text-primary" size={28} aria-hidden="true" />
                  <h3 className="mt-4 text-xl font-bold">{value.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{value.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16 text-center lg:px-8">
          {contentError && <p role="status" className="mb-4 text-sm text-muted-foreground">Showing standard company information: {contentError}</p>}
          <h2 className="text-3xl font-bold">{content.about_cta_title || "How can we help?"}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">{content.about_cta_text || "Contact Jolu Automobile with your vehicle requirements or questions about our services."}</p>
          <Button asChild size="lg" className="mt-6"><Link to="/contact">Contact our team</Link></Button>
        </section>
      </main>
      <Footer />
    </div>
  );
}
