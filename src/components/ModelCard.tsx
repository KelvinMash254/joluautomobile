import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Zap, Gauge, Fuel } from "lucide-react";

interface ModelCardProps {
  name: string;
  tagline: string;
  image: string;
  specs: {
    power: string;
    speed: string;
    range: string;
  };
  link: string;
}

const ModelCard = ({ name, tagline, image, specs, link }: ModelCardProps) => {
  return (
    <div className="group relative bg-card rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2">
      {/* Image Container */}
      <div className="relative h-64 md:h-80 overflow-hidden bg-gradient-to-br from-muted to-background">
        <img
          src={image}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Title */}
        <div>
          <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
            {name}
          </h3>
          <p className="text-muted-foreground mt-1">{tagline}</p>
        </div>

        {/* Specs */}
        <div className="grid grid-cols-3 gap-4 py-4 border-t border-b border-border">
          <div className="flex flex-col items-center">
            <Gauge className="text-primary mb-2" size={20} />
            <span className="text-sm font-semibold text-foreground">{specs.power}</span>
            <span className="text-xs text-muted-foreground">Power</span>
          </div>
          <div className="flex flex-col items-center">
            <Zap className="text-primary mb-2" size={20} />
            <span className="text-sm font-semibold text-foreground">{specs.speed}</span>
            <span className="text-xs text-muted-foreground">0-100 kph</span>
          </div>
          <div className="flex flex-col items-center">
            <Fuel className="text-primary mb-2" size={20} />
            <span className="text-sm font-semibold text-foreground">{specs.range}</span>
            <span className="text-xs text-muted-foreground">Fuel Range</span>
          </div>
        </div>

        {/* CTA */}
        <div className="flex gap-3 pt-2">
          <Button asChild className="flex-1 group/btn">
            <Link to={link}>
              Explore Model
              <ArrowRight className="ml-2 group-hover/btn:translate-x-1 transition-transform" size={16} />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/contact">Inquire</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ModelCard;
