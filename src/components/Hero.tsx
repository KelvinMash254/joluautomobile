import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Car, Calendar, Banknote, Tag, ArrowRight } from "lucide-react";
import heroImage from "@/assets/hero-car.jpg";

const Hero = () => {
  const quickActions = [
    {
      icon: Car,
      title: "Browse vehicles",
      description: "Explore current listings",
      link: "/models",
      color: "from-primary/90 to-primary"
    },
    {
      icon: Calendar,
      title: "Car hire",
      description: "See available vehicles",
      link: "/car-hire",
      color: "from-secondary/90 to-secondary"
    },
    {
      icon: Banknote,
      title: "Request a quote",
      description: "Talk to our team",
      link: "/contact",
      color: "from-primary/90 to-primary"
    },
    {
      icon: Tag,
      title: "Used vehicles",
      description: "Browse pre-owned listings",
      link: "/used-cars",
      color: "from-secondary/90 to-secondary"
    }
  ];

  return (
    <section className="relative min-h-screen w-full overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Jolu Automobile - Kenya's Trusted Car Dealer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative min-h-screen container mx-auto px-4 lg:px-8 pt-32 pb-20">
        <div className="max-w-4xl space-y-8 animate-fade-in-up">
          {/* Eyebrow */}
          <div className="inline-flex items-center space-x-2 bg-primary/20 backdrop-blur-sm border border-primary/30 rounded-full px-5 py-2.5">
            <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
            <span className="text-sm font-semibold text-white">
              Jolu Automobile · Kenya
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-tight">
            Drive Your
            <br />
            <span className="text-primary">Your Next Journey</span>
          </h1>

          {/* Subheadline */}
          <p className="text-xl md:text-2xl text-gray-200 max-w-2xl leading-relaxed">
            Explore current vehicle listings, pre-owned cars, and car hire options. Contact our team for availability and quotations.
          </p>

          {/* Main CTA */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button 
              size="lg" 
              asChild 
              className="group text-lg px-10 py-7 shadow-glow hover:shadow-[0_0_50px_hsl(4_86%_58%/0.5)] transition-all"
            >
              <Link to="/models">
                Explore All Vehicles
                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="group text-lg px-10 py-7 bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white hover:text-secondary transition-all"
            >
              <Link to="/contact">
                Contact Us
              </Link>
            </Button>
          </div>
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mt-16 md:mt-24">
          {quickActions.map((action, index) => (
            <Link
              key={action.title}
              to={action.link}
              className="group relative bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-md border border-white/20 rounded-2xl p-6 hover:from-white/20 hover:to-white/10 hover:border-primary/50 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${action.color} mb-4 group-hover:scale-110 transition-transform`}>
                <action.icon className="text-white" size={24} />
              </div>
              <h3 className="text-white font-bold text-lg mb-1 group-hover:text-primary transition-colors">
                {action.title}
              </h3>
              <p className="text-gray-300 text-sm">
                {action.description}
              </p>
              <ArrowRight 
                className="absolute top-6 right-6 text-white/40 group-hover:text-primary group-hover:translate-x-1 transition-all" 
                size={18} 
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
