import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Target, Eye, Award, Users } from "lucide-react";
import heroImage from "@/assets/hero-car.jpg";

const About = () => {
  const values = [
    {
      icon: Target,
      title: "Quality Assurance",
      description:
        "Every vehicle undergoes thorough inspection to ensure reliability, safety, and performance standards.",
    },
    {
      icon: Eye,
      title: "Transparency",
      description:
        "Clear pricing, honest assessments, and straightforward processes in all our dealings.",
    },
    {
      icon: Award,
      title: "Service Excellence",
      description:
        "Professional guidance and comprehensive support from selection to after-sales service.",
    },
    {
      icon: Users,
      title: "Customer First",
      description:
        "Building lasting relationships through trust, reliability, and personalized automotive solutions.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative h-[60vh] overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImage} alt="Jolu Story" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
        </div>
        <div className="relative h-full container mx-auto px-4 lg:px-8 flex items-center">
          <div className="max-w-2xl animate-fade-in-up">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              About Jolu
            </span>
            <h1 className="text-5xl md:text-6xl font-bold mt-2 mb-6 text-white">
              Kenya's Trusted Automotive Partner
            </h1>
            <p className="text-xl text-gray-200">
              At Jolu Automobile, we provide comprehensive automotive solutions across Kenya — from quality 
              new and used vehicles to flexible car hire services, with plans to expand into vehicle imports.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-4">Our Mission</h2>
              <p className="text-lg text-muted-foreground">
                To provide Kenyan customers with exceptional automotive solutions — from quality new and 
                used vehicles to flexible car hire services — backed by transparent service, expert guidance, 
                and a commitment to customer satisfaction at every touchpoint.
              </p>
            </div>
            <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <h2 className="text-3xl font-bold mb-4">Our Vision</h2>
              <p className="text-lg text-muted-foreground">
                To become Kenya's most trusted automotive partner by offering comprehensive vehicle solutions 
                that meet diverse needs — expanding to include vehicle importation services and setting 
                the standard for reliability, transparency, and customer care in the Kenyan automotive sector.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Our Values
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-2 text-secondary-foreground">
              What Drives Us
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <div
                key={value.title}
                className="text-center p-6 rounded-xl bg-background animate-scale-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
                  <value.icon className="text-primary" size={32} />
                </div>
                <h3 className="text-xl font-bold mb-3">{value.title}</h3>
                <p className="text-muted-foreground">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "1000+", label: "Happy Customers" },
              { value: "95%", label: "Customer Satisfaction" },
              { value: "3", label: "Service Areas" },
              { value: "24/7", label: "Customer Support" },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="text-5xl font-bold text-primary mb-2">{stat.value}</div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Join the Jolu Family</h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
            Experience the difference that true automotive excellence makes. Schedule your test
            drive today.
          </p>
          <Button size="lg" variant="secondary" asChild className="text-lg px-8 py-6">
            <Link to="/contact">Get Started</Link>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;
