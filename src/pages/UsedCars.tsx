import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ModelCard from "@/components/ModelCard";
import { Button } from "@/components/ui/button";
import { Filter, SlidersHorizontal } from "lucide-react";
import modelSedan from "@/assets/model-sedan.jpg";
import modelSuv from "@/assets/model-suv.jpg";
import modelCoupe from "@/assets/model-coupe.jpg";

const UsedCars = () => {
  const usedCars = [
    {
      name: "Toyota Land Cruiser V8 2019",
      tagline: "85,000 km • Excellent Condition",
      image: modelSuv,
      specs: {
        power: "381 HP",
        speed: "6.7s",
        range: "700 km",
      },
      link: "/contact",
    },
    {
      name: "Mercedes-Benz E-Class 2020",
      tagline: "62,000 km • Single Owner",
      image: modelSedan,
      specs: {
        power: "255 HP",
        speed: "6.3s",
        range: "850 km",
      },
      link: "/contact",
    },
    {
      name: "Toyota RAV4 2021",
      tagline: "45,000 km • Well Maintained",
      image: modelCoupe,
      specs: {
        power: "203 HP",
        speed: "8.4s",
        range: "750 km",
      },
      link: "/contact",
    },
    {
      name: "Toyota Land Cruiser V8 2018",
      tagline: "110,000 km • Full Service History",
      image: modelSuv,
      specs: {
        power: "381 HP",
        speed: "6.7s",
        range: "700 km",
      },
      link: "/contact",
    },
    {
      name: "Mercedes-Benz E-Class 2019",
      tagline: "72,000 km • Premium Package",
      image: modelSedan,
      specs: {
        power: "255 HP",
        speed: "6.3s",
        range: "850 km",
      },
      link: "/contact",
    },
    {
      name: "Toyota RAV4 2020",
      tagline: "58,000 km • Like New",
      image: modelCoupe,
      specs: {
        power: "203 HP",
        speed: "8.4s",
        range: "750 km",
      },
      link: "/contact",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="pt-32 pb-16 bg-gradient-to-b from-secondary to-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="max-w-3xl mx-auto text-center animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Quality Used Cars in Kenya
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Inspected, certified, and ready for the road. Find your perfect pre-owned vehicle with confidence.
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="py-6 border-b bg-card">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Showing {usedCars.length} used vehicles
              </span>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="gap-2">
                <Filter size={16} />
                Filter
              </Button>
              <Button variant="outline" className="gap-2">
                <SlidersHorizontal size={16} />
                Sort
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Cars Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {usedCars.map((car, index) => (
              <div key={`${car.name}-${index}`} className="animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <ModelCard {...car} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Buy Used */}
      <section className="py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold mb-6">Why Choose Jolu Used Cars?</h2>
            <div className="grid md:grid-cols-3 gap-8 mt-12">
              <div className="bg-background p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-3">Certified Quality</h3>
                <p className="text-muted-foreground">Every vehicle undergoes rigorous 150-point inspection</p>
              </div>
              <div className="bg-background p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-3">Warranty Included</h3>
                <p className="text-muted-foreground">All used cars come with comprehensive warranty coverage</p>
              </div>
              <div className="bg-background p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-3">Fair Pricing</h3>
                <p className="text-muted-foreground">Competitive market pricing with transparent history</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default UsedCars;
