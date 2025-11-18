import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Shield, MapPin, Check, Clock } from "lucide-react";
import modelSedan from "@/assets/model-sedan.jpg";
import modelSuv from "@/assets/model-suv.jpg";
import modelCoupe from "@/assets/model-coupe.jpg";
import { Link } from "react-router-dom";

const CarHire = () => {
  const rentalFleet = [
    {
      name: "Toyota RAV4",
      category: "Compact SUV",
      image: modelCoupe,
      dailyRate: "7,500",
      weeklyRate: "45,000",
      monthlyRate: "150,000",
      features: ["5 Seats", "Automatic", "Air Conditioning", "GPS"],
    },
    {
      name: "Mercedes-Benz E-Class",
      category: "Luxury Sedan",
      image: modelSedan,
      dailyRate: "12,000",
      weeklyRate: "75,000",
      monthlyRate: "250,000",
      features: ["5 Seats", "Automatic", "Premium Interior", "GPS"],
    },
    {
      name: "Toyota Land Cruiser V8",
      category: "Premium SUV",
      image: modelSuv,
      dailyRate: "15,000",
      weeklyRate: "95,000",
      monthlyRate: "320,000",
      features: ["7 Seats", "4WD", "Luxury Package", "GPS"],
    },
  ];

  const benefits = [
    {
      icon: Calendar,
      title: "Flexible Rental Periods",
      description: "Daily, weekly, or monthly rental options to suit your needs",
    },
    {
      icon: Shield,
      title: "Fully Insured",
      description: "Comprehensive insurance coverage included in all rentals",
    },
    {
      icon: MapPin,
      title: "Nationwide Service",
      description: "Pick-up and drop-off available across major Kenyan cities",
    },
    {
      icon: Clock,
      title: "24/7 Support",
      description: "Round-the-clock customer support and roadside assistance",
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
              Car Hire & Leasing Services
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Flexible car rental solutions for business and leisure. Quality vehicles at competitive rates across Kenya.
            </p>
            <Button size="lg" asChild>
              <Link to="/contact">Get a Quote</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((benefit, index) => (
              <Card key={benefit.title} className="text-center animate-scale-in" style={{ animationDelay: `${index * 0.1}s` }}>
                <CardHeader>
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mx-auto mb-4">
                    <benefit.icon className="text-primary" size={24} />
                  </div>
                  <CardTitle className="text-lg">{benefit.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{benefit.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Rental Fleet */}
      <section className="py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4">Our Rental Fleet</h2>
            <p className="text-muted-foreground text-lg">Choose from our diverse range of quality vehicles</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {rentalFleet.map((vehicle, index) => (
              <Card key={vehicle.name} className="overflow-hidden animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={vehicle.image}
                    alt={vehicle.name}
                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                  />
                </div>
                <CardHeader>
                  <CardTitle>{vehicle.name}</CardTitle>
                  <CardDescription>{vehicle.category}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Daily</span>
                      <span className="font-semibold">KSh {vehicle.dailyRate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Weekly</span>
                      <span className="font-semibold">KSh {vehicle.weeklyRate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Monthly</span>
                      <span className="font-semibold">KSh {vehicle.monthlyRate}</span>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t space-y-2">
                    {vehicle.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-2">
                        <Check className="text-primary" size={16} />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Button className="w-full mt-4" asChild>
                    <Link to="/contact">Book Now</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Rental Process */}
      <section className="py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-4xl font-bold text-center mb-12">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  1
                </div>
                <h3 className="text-xl font-semibold mb-2">Choose Your Vehicle</h3>
                <p className="text-muted-foreground">Select from our diverse fleet of quality vehicles</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  2
                </div>
                <h3 className="text-xl font-semibold mb-2">Book & Confirm</h3>
                <p className="text-muted-foreground">Complete booking with required documentation</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  3
                </div>
                <h3 className="text-xl font-semibold mb-2">Pick Up & Drive</h3>
                <p className="text-muted-foreground">Collect your vehicle and hit the road</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Rent?</h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
            Contact us today for a customized quote or to check vehicle availability
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link to="/contact">Contact Us</Link>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default CarHire;
