import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ModelCard from "@/components/ModelCard";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Filter } from "lucide-react";
import modelSedan from "@/assets/model-sedan.jpg";
import modelSuv from "@/assets/model-suv.jpg";
import modelCoupe from "@/assets/model-coupe.jpg";

const Models = () => {
  const models = [
    {
      name: "Toyota Land Cruiser V8",
      tagline: "Legendary Off-Road Power",
      image: modelSuv,
      specs: {
        power: "381 HP",
        speed: "6.7s",
        range: "700 km",
      },
      link: "/models/land-cruiser",
    },
    {
      name: "Mercedes-Benz E-Class",
      tagline: "Executive Luxury",
      image: modelSedan,
      specs: {
        power: "255 HP",
        speed: "6.3s",
        range: "850 km",
      },
      link: "/models/e-class",
    },
    {
      name: "Toyota RAV4",
      tagline: "Urban Adventure SUV",
      image: modelCoupe,
      specs: {
        power: "203 HP",
        speed: "8.4s",
        range: "750 km",
      },
      link: "/models/rav4",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="pt-32 pb-16 bg-gradient-to-b from-secondary to-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="max-w-3xl animate-fade-in-up">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Our Vehicle Collection
            </span>
            <h1 className="text-5xl md:text-6xl font-bold mt-2 mb-6">
              Find Your Perfect Vehicle
            </h1>
            <p className="text-xl text-muted-foreground">
              Browse our selection of quality new and used vehicles. From rugged SUVs to executive 
              sedans, find the perfect match for your lifestyle and budget.
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-8 border-b border-border">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <p className="text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{models.length}</span> models
              </p>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" className="group">
                <Filter className="mr-2 group-hover:rotate-90 transition-transform" size={18} />
                Filter Models
              </Button>
              <Button variant="outline" asChild>
                <Link to="/configurator">Configure</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Models Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {models.map((model, index) => (
              <div
                key={model.name}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <ModelCard {...model} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compare Section */}
      <section className="py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <h2 className="text-4xl font-bold mb-6 text-secondary-foreground">
            Can't Decide? Compare Models
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
            Use our comparison tool to see how our models stack up side-by-side and find the
            perfect fit for your lifestyle.
          </p>
          <Button size="lg" asChild>
            <Link to="/compare">Compare Models</Link>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Models;
