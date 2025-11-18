import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    model: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Thank you! We'll contact you within 24 hours.");
    setFormData({ name: "", email: "", phone: "", model: "", message: "" });
  };

  const contactInfo = [
    {
      icon: Phone,
      title: "Call Us",
      details: "+254 705 038 679",
      subtext: "+254 743 682 700",
    },
    {
      icon: Mail,
      title: "Email Us",
      details: "info@joluautomobile.com",
      subtext: "We respond within 24 hours",
    },
    {
      icon: MapPin,
      title: "Main Office - Nairobi",
      details: "Simba Close, New Garden Estate Rd",
      subtext: "Thome Estate, Nairobi, Kenya",
    },
    {
      icon: MapPin,
      title: "Regional Office - Nakuru",
      details: "KFA Building, Geoffrey Kamau Ave",
      subtext: "Next to Rubis Petrol Station, Nakuru",
    },
    {
      icon: Clock,
      title: "Business Hours",
      details: "Mon-Sat: 8am-6pm",
      subtext: "Sunday: 10am-4pm",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-32 pb-16">
        <div className="container mx-auto px-4 lg:px-8">
          {/* Header */}
          <div className="text-center mb-16 animate-fade-in-up">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Get In Touch
            </span>
            <h1 className="text-5xl md:text-6xl font-bold mt-2 mb-6">
              Let's Start Your Journey
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Schedule a test drive, ask questions, or explore financing options. Our team is here
              to help.
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-8 max-w-7xl mx-auto">
            {/* Contact Form */}
            <Card className="lg:col-span-3 animate-fade-in">
              <CardHeader>
                <CardTitle className="text-2xl">Book Your Test Drive</CardTitle>
                <CardDescription>
                  Fill out the form below and our team will contact you to schedule your
                  personalized experience.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address *</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email address"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+254 XXX XXX XXX"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="model">Interested Model</Label>
                      <Input
                        id="model"
                        placeholder="e.g., Jolu LX Sedan"
                        value={formData.model}
                        onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      placeholder="Tell us about your needs and preferences..."
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    />
                  </div>

                  <Button type="submit" size="lg" className="w-full">
                    Submit Request
                  </Button>

                  <p className="text-xs text-muted-foreground text-center">
                    By submitting this form, you agree to our Terms of Service and Privacy Policy.
                  </p>
                </form>
              </CardContent>
            </Card>

            {/* Contact Info */}
            <div className="lg:col-span-2 space-y-6">
              {contactInfo.map((info, index) => (
                <Card
                  key={info.title}
                  className="animate-slide-in-right"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <info.icon className="text-primary" size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg mb-1">{info.title}</h3>
                        <p className="text-foreground font-medium">{info.details}</p>
                        <p className="text-sm text-muted-foreground mt-1">{info.subtext}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

<Card className="animate-scale-in" style={{ animationDelay: "0.4s" }}>
  <CardContent className="p-0">
    <div className="h-64 rounded-lg overflow-hidden">
      <iframe
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.9054672344837!2d36.8729246!3d-1.2256593999999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x182f15e36827a427%3A0x99f4140fa95df719!2sSimba%20Close%2C%20Nairobi%2C%20Kenya!5e0!3m2!1sen!2sus!4v1763468492706!5m2!1sen!2sus"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      ></iframe>
    </div>
  </CardContent>
</Card>

            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <section className="py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <h2 className="text-4xl font-bold mb-4 text-secondary-foreground">
            Prefer to Visit in Person?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
            Visit any of our showrooms to experience the Jolu difference firsthand. Our experts are
            ready to assist you.
          </p>
          <Button size="lg" asChild>
            <a href="#dealers">Find a Dealer Near You</a>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Contact;
