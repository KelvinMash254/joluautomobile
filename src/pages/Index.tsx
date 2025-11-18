import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ModelCard from "@/components/ModelCard";
import VehicleSearch from "@/components/VehicleSearch";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Shield, Zap, Award, ArrowRight, Check } from "lucide-react";
import modelSedan from "@/assets/model-sedan.jpg";
import modelSuv from "@/assets/model-suv.jpg";
import modelCoupe from "@/assets/model-coupe.jpg";

const Index = () => {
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

  const features = [
    {
      icon: Zap,
      title: "Wide Selection",
      description:
        "From brand new vehicles to quality-inspected used cars, find the perfect match for your needs and budget.",
    },
    {
      icon: Shield,
      title: "Quality Assured",
      description:
        "Every vehicle undergoes thorough inspection and comes with comprehensive warranty options for peace of mind.",
    },
    {
      icon: Award,
      title: "Flexible Solutions",
      description:
        "Car hire options with competitive rates, ideal for both short-term rentals and long-term leasing.",
    },
  ];

  const additionalServices = [
    {
      title: "Import Facilitation",
      description: "Professional assistance with vehicle importation, handling customs, compliance, and logistics.",
    },
    {
      title: "Genuine Spare Parts",
      description: "Access to authentic spare parts and accessories for all major vehicle brands.",
    },
  ];

  const benefits = [
    "New and quality used vehicles",
    "Comprehensive vehicle inspection",
    "Flexible financing options",
    "Car hire with competitive rates",
    "After-sales support & service",
    "Trade-in & vehicle exchange",
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />

      {/* Vehicle Search Section */}
      <VehicleSearch />

      {/* Services Overview */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="text-center mb-16 animate-fade-in">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Our Services
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-2 mb-4">
              Complete Automotive Solutions
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              From brand new vehicles to quality used cars and flexible hire options
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <Card className="text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2">
              <CardHeader>
                <CardTitle className="text-2xl">New Cars</CardTitle>
                <CardDescription>Latest models with full warranty</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">
                  Browse our collection of brand new vehicles from trusted manufacturers
                </p>
                <Button asChild className="w-full">
                  <Link to="/models">View New Cars</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2">
              <CardHeader>
                <CardTitle className="text-2xl">Used Cars</CardTitle>
                <CardDescription>Certified pre-owned vehicles</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">
                  Quality inspected used cars with comprehensive warranty options
                </p>
                <Button asChild className="w-full">
                  <Link to="/used-cars">View Used Cars</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2">
              <CardHeader>
                <CardTitle className="text-2xl">Car Hire</CardTitle>
                <CardDescription>Flexible rental solutions</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">
                  Daily, weekly, or monthly rentals with competitive rates
                </p>
                <Button asChild className="w-full">
                  <Link to="/car-hire">View Hire Options</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center mb-16 animate-fade-in">
            <h3 className="text-3xl font-bold mt-2 mb-4">
              Featured New Vehicles
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-in-up">
            {models.map((model, index) => (
              <div key={model.name} style={{ animationDelay: `${index * 0.1}s` }}>
                <ModelCard {...model} />
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button size="lg" variant="outline" asChild className="group">
              <Link to="/models">
                View All Models
                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Why Choose Jolu */}
      <section className="py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Why Choose Jolu
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-2 mb-4 text-secondary-foreground">
              Your Trusted Automotive Partner
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="text-center p-8 rounded-2xl bg-background hover:shadow-xl transition-all duration-300 hover:-translate-y-2 animate-scale-in"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
                  <feature.icon className="text-primary" size={32} />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>

          <div className="bg-background rounded-2xl p-8 md:p-12 shadow-xl">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-3xl font-bold mb-6">Why Choose Jolu Automobile</h3>
                <div className="space-y-4">
                  {benefits.map((benefit) => (
                    <div key={benefit} className="flex items-start space-x-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center mt-0.5">
                        <Check className="text-primary" size={14} />
                      </div>
                      <span className="text-foreground">{benefit}</span>
                    </div>
                  ))}
                </div>
                <Button size="lg" className="mt-8" asChild>
                  <Link to="/contact">Schedule Test Drive</Link>
                </Button>
              </div>
              <div className="relative h-64 md:h-full min-h-[300px] rounded-xl overflow-hidden">
                <img
                  src={modelSedan}
                  alt="Premium Jolu Experience"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Additional Services */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Additional Services
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-2 mb-4">
              Comprehensive Automotive Solutions
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Beyond buying and leasing, we offer specialized services to support all your vehicle needs
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {additionalServices.map((service, index) => (
              <Card
                key={service.title}
                className="text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader>
                  <CardTitle className="text-2xl">{service.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-lg">{service.description}</p>
                  <Button asChild className="mt-6 w-full">
                    <Link to="/contact">Learn More</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to Experience Jolu?
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
            Visit our showroom or book a test drive today. Experience quality vehicles and 
            exceptional service across Kenya.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              variant="secondary"
              asChild
              className="text-lg px-8 py-6"
            >
              <Link to="/contact">Book Test Drive</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="text-lg px-8 py-6 border-white text-white hover:bg-white hover:text-primary"
            >
              <Link to="/models">Browse Vehicles</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
