import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Share2 } from "lucide-react";
import modelSedan from "@/assets/model-sedan.jpg";
import { toast } from "sonner";

const Configurator = () => {
  const [selectedModel, setSelectedModel] = useState("lx-sedan");
  const [selectedColor, setSelectedColor] = useState("red");
  const [selectedWheels, setSelectedWheels] = useState("sport");
  const [selectedInterior, setSelectedInterior] = useState("black");

  const models = [
    { id: "lx-sedan", name: "LX Sedan", price: 78900 },
    { id: "rx-suv", name: "RX SUV", price: 89900 },
    { id: "sx-coupe", name: "SX Coupe", price: 98900 },
  ];

  const colors = [
    { id: "red", name: "Crimson Red", hex: "#EF3E36", price: 0 },
    { id: "black", name: "Midnight Black", hex: "#1A1A1A", price: 0 },
    { id: "white", name: "Pearl White", hex: "#F5F5F5", price: 1500 },
    { id: "silver", name: "Metallic Silver", hex: "#A8A8A8", price: 1000 },
    { id: "blue", name: "Ocean Blue", hex: "#0056A3", price: 1500 },
  ];

  const wheels = [
    { id: "standard", name: "18\" Standard", price: 0 },
    { id: "sport", name: "20\" Sport", price: 2500 },
    { id: "premium", name: "21\" Premium", price: 4000 },
  ];

  const interiors = [
    { id: "black", name: "Black Leather", price: 0 },
    { id: "beige", name: "Beige Leather", price: 1500 },
    { id: "red", name: "Red Sport", price: 2500 },
  ];

  const calculateTotal = () => {
    const modelPrice = models.find((m) => m.id === selectedModel)?.price || 0;
    const colorPrice = colors.find((c) => c.id === selectedColor)?.price || 0;
    const wheelPrice = wheels.find((w) => w.id === selectedWheels)?.price || 0;
    const interiorPrice = interiors.find((i) => i.id === selectedInterior)?.price || 0;
    
    return modelPrice + colorPrice + wheelPrice + interiorPrice;
  };

  const handleShare = () => {
    const config = {
      model: selectedModel,
      color: selectedColor,
      wheels: selectedWheels,
      interior: selectedInterior,
    };
    const url = `${window.location.origin}/configurator?config=${btoa(JSON.stringify(config))}`;
    navigator.clipboard.writeText(url);
    toast.success("Configuration link copied to clipboard!");
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-24 pb-16">
        <div className="container mx-auto px-4 lg:px-8">
          {/* Header */}
          <div className="text-center mb-12 animate-fade-in-up">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Build Your Jolu
            </span>
            <h1 className="text-5xl md:text-6xl font-bold mt-2 mb-4">
              Configure Your Dream Car
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Customize every detail to create a vehicle that's uniquely yours
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Configuration Panel */}
            <div className="lg:col-span-2 space-y-6">
              {/* Vehicle Preview */}
              <Card className="overflow-hidden animate-fade-in">
                <CardContent className="p-0">
                  <div className="relative h-96 bg-gradient-to-br from-muted to-background">
                    <img
                      src={modelSedan}
                      alt="Configured vehicle"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-4 right-4">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={handleShare}
                        className="shadow-lg"
                      >
                        <Share2 className="mr-2" size={16} />
                        Share Config
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Configuration Options */}
              <Card className="animate-scale-in">
                <CardHeader>
                  <CardTitle>Customize Your Jolu</CardTitle>
                  <CardDescription>
                    Select your preferences to build your perfect vehicle
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="model" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="model">Model</TabsTrigger>
                      <TabsTrigger value="color">Color</TabsTrigger>
                      <TabsTrigger value="wheels">Wheels</TabsTrigger>
                      <TabsTrigger value="interior">Interior</TabsTrigger>
                    </TabsList>

                    {/* Model Selection */}
                    <TabsContent value="model" className="space-y-4 mt-6">
                      {models.map((model) => (
                        <div
                          key={model.id}
                          onClick={() => setSelectedModel(model.id)}
                          className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                            selectedModel === model.id
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold text-lg">{model.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                Starting at {model.price.toLocaleString()}
                              </p>
                            </div>
                            {selectedModel === model.id && (
                              <Check className="text-primary" size={24} />
                            )}
                          </div>
                        </div>
                      ))}
                    </TabsContent>

                    {/* Color Selection */}
                    <TabsContent value="color" className="space-y-4 mt-6">
                      <div className="grid grid-cols-2 gap-4">
                        {colors.map((color) => (
                          <div
                            key={color.id}
                            onClick={() => setSelectedColor(color.id)}
                            className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                              selectedColor === color.id
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <div
                                className="w-12 h-12 rounded-full border-2 border-border shadow-md"
                                style={{ backgroundColor: color.hex }}
                              />
                              <div className="flex-1">
                                <h4 className="font-semibold">{color.name}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {color.price > 0 ? `+${color.price.toLocaleString()}` : "Included"}
                                </p>
                              </div>
                              {selectedColor === color.id && (
                                <Check className="text-primary" size={20} />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    {/* Wheels Selection */}
                    <TabsContent value="wheels" className="space-y-4 mt-6">
                      {wheels.map((wheel) => (
                        <div
                          key={wheel.id}
                          onClick={() => setSelectedWheels(wheel.id)}
                          className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                            selectedWheels === wheel.id
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold">{wheel.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                {wheel.price > 0 ? `+${wheel.price.toLocaleString()}` : "Included"}
                              </p>
                            </div>
                            {selectedWheels === wheel.id && (
                              <Check className="text-primary" size={24} />
                            )}
                          </div>
                        </div>
                      ))}
                    </TabsContent>

                    {/* Interior Selection */}
                    <TabsContent value="interior" className="space-y-4 mt-6">
                      {interiors.map((interior) => (
                        <div
                          key={interior.id}
                          onClick={() => setSelectedInterior(interior.id)}
                          className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                            selectedInterior === interior.id
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold">{interior.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                {interior.price > 0
                                  ? `+${interior.price.toLocaleString()}`
                                  : "Included"}
                              </p>
                            </div>
                            {selectedInterior === interior.id && (
                              <Check className="text-primary" size={24} />
                            )}
                          </div>
                        </div>
                      ))}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            {/* Summary Panel */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24 animate-slide-in-right">
                <CardHeader>
                  <CardTitle>Configuration Summary</CardTitle>
                  <CardDescription>Your custom build details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Model</span>
                      <span className="font-semibold">
                        {models.find((m) => m.id === selectedModel)?.name}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Color</span>
                      <span className="font-semibold">
                        {colors.find((c) => c.id === selectedColor)?.name}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Wheels</span>
                      <span className="font-semibold">
                        {wheels.find((w) => w.id === selectedWheels)?.name}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Interior</span>
                      <span className="font-semibold">
                        {interiors.find((i) => i.id === selectedInterior)?.name}
                      </span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-6">
                      <span className="text-lg font-semibold">Total Price</span>
                      <span className="text-3xl font-bold text-primary">
                        {calculateTotal().toLocaleString()}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <Button className="w-full" size="lg">
                        Request Quote
                      </Button>
                      <Button variant="outline" className="w-full" size="lg">
                        Save Configuration
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground mt-4 text-center">
                      Final price may vary based on location and incentives
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Configurator;
