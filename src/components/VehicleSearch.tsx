import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

const VehicleSearch = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const bodyTypes = [
    { image: "/bodytypes/sedan.jpg", name: "Sedan", description: "4-door comfort", link: "/models?bodyType=sedan" },
    { image: "/bodytypes/coupe.jpg", name: "Coupe", description: "2-door style", link: "/models?bodyType=coupe" },
    { image: "/bodytypes/suv.jpg", name: "SUV", description: "Versatile power", link: "/models?bodyType=suv" },
    { image: "/bodytypes/cabriolet.jpg", name: "Cabriolet", description: "Open-top freedom", link: "/models?bodyType=cabriolet" },
    { image: "/bodytypes/pickup.jpg", name: "Pickup", description: "Heavy duty", link: "/models?bodyType=pickup" },
    { image: "/bodytypes/van.jpg", name: "Van", description: "Family space", link: "/models?bodyType=van" },
  ];

  const brands = [
    { name: "Toyota", logo: "/logos/toyota.png" },
    { name: "Nissan", logo: "/logos/nissan.png" },
    { name: "Mazda", logo: "/logos/mazda.png" },
    { name: "Volkswagen", logo: "/logos/volkswagen.png" },
    { name: "Subaru", logo: "/logos/subaru.png" },
    { name: "Audi", logo: "/logos/audi.jpg" },
    { name: "Land Rover", logo: "/logos/landrover.jpg" },
    { name: "Mitsubishi", logo: "/logos/mitsubishi.png" },
    { name: "Honda", logo: "/logos/honda.png" },
    { name: "BMW", logo: "/logos/bmw.jpg" },
    { name: "Mercedes Benz", logo: "/logos/mercedes-benz.png" },
  ];

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 animate-fade-in-up">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Find What <span className="text-primary">Fits You</span>
          </h2>
          <p className="text-xl text-muted-foreground">
            We help you find a car that fits your personality, dream and pocket!
          </p>
        </div>

        {/* TABS */}
        <Tabs defaultValue="name" className="w-full max-w-3xl mx-auto mb-16">
          <TabsList className="grid grid-cols-3 w-full mb-8">
            <TabsTrigger value="name">Search by Name</TabsTrigger>
            <TabsTrigger value="brand">Filter by Brand</TabsTrigger>
            <TabsTrigger value="body">Filter by Body Type</TabsTrigger>
          </TabsList>

          {/* --- TAB 1: SEARCH BY NAME --- */}
          <TabsContent value="name">
            <div className="max-w-2xl mx-auto animate-fade-in-up">
              <form
                className="relative"
                onSubmit={(event) => {
                  event.preventDefault();
                  const query = searchQuery.trim();
                  navigate(query ? `/models?q=${encodeURIComponent(query)}` : "/models");
                }}
              >
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                <Input
                  type="text"
                  placeholder="Search any vehicle name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search vehicles by name"
                  className="pl-12 pr-32 py-6 text-lg border-2 focus:border-primary"
                />
                <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2" size="lg">
                  Search
                </Button>
              </form>
            </div>
          </TabsContent>

          {/* --- TAB 2: FILTER BY BRAND --- */}
          <TabsContent value="brand">
            <h3 className="text-2xl font-bold mb-6 text-center">Select a Brand</h3>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-fade-in-up">
              {brands.map((brand, index) => (
                <Link
                  key={brand.name}
                  to={`/models?make=${encodeURIComponent(brand.name)}`}
                  className="bg-card border-2 border-border px-4 py-3 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-center flex flex-col items-center gap-2 animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.04}s` }}
                >
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    className="w-12 h-12 object-contain mx-auto"
                  />
                  <span className="font-medium text-foreground group-hover:text-primary">
                    {brand.name}
                  </span>
                </Link>
              ))}
            </div>
          </TabsContent>

          {/* --- TAB 3: FILTER BY BODY TYPE (Now with real images) --- */}
          <TabsContent value="body">
            <h3 className="text-2xl font-bold mb-6 text-center">Browse by Body Type</h3>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {bodyTypes.map((type, index) => (
                <Link
                  key={type.name}
                  to={type.link}
                  className="group bg-card border-2 border-border rounded-xl p-4 hover:border-primary hover:shadow-lg transition-all duration-300 hover:-translate-y-1 text-center animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <img
                    src={type.image}
                    alt={type.name}
                    className="w-full h-24 object-contain rounded-lg mb-3"
                  />

                  <h4 className="font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                    {type.name}
                  </h4>

                  <p className="text-sm text-muted-foreground">{type.description}</p>
                </Link>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* ADVANCED SEARCH */}
        <div className="text-center mt-8">
          <Button variant="outline" size="lg" asChild>
            <Link to="/models">Advanced Search</Link>
          </Button>
        </div>

      </div>
    </section>
  );
};

export default VehicleSearch;
