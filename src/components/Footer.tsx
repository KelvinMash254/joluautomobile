import { Link } from "react-router-dom";
import { Facebook, Instagram, Twitter, Youtube, Mail, Phone, MapPin } from "lucide-react";
import joluLogo from "@/assets/jolu-logo.png";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    models: [
      { name: "Jolu LX Sedan", path: "/models/lx-sedan" },
      { name: "Jolu RX SUV", path: "/models/rx-suv" },
      { name: "Jolu SX Coupe", path: "/models/sx-coupe" },
      { name: "Compare Models", path: "/models" },
    ],
    company: [
      { name: "About Us", path: "/about" },
      { name: "Careers", path: "/careers" },
      { name: "News & Media", path: "/news" },
      { name: "Sustainability", path: "/sustainability" },
    ],
    support: [
      { name: "Contact Us", path: "/contact" },
      { name: "Find a Dealer", path: "/dealers" },
      { name: "Book Test Drive", path: "/contact" },
      { name: "Owner Support", path: "/support" },
    ],
    legal: [
      { name: "Privacy Policy", path: "/privacy" },
      { name: "Terms of Service", path: "/terms" },
      { name: "Cookie Policy", path: "/cookies" },
    ],
  };

  const socialLinks = [
    { icon: Facebook, href: "#", label: "Facebook" },
    { icon: Instagram, href: "#", label: "Instagram" },
    { icon: Twitter, href: "#", label: "Twitter" },
    { icon: Youtube, href: "#", label: "YouTube" },
  ];

  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container mx-auto px-4 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <Link to="/" className="inline-block mb-6">
              <img src={joluLogo} alt="Jolu Automobile" className="h-14 w-auto" />
            </Link>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Driving innovation in luxury automotive excellence. Experience the future of
              premium vehicles with cutting-edge technology and timeless design.
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex items-center space-x-3">
                <Phone size={18} className="text-primary" />
                <span>+254 705 038 679 | +254 743 682 700</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail size={18} className="text-primary" />
                <span>info@joluautomobile.com</span>
              </div>
              <div className="flex items-center space-x-3">
                <MapPin size={18} className="text-primary" />
                <span>Head Office - Simba Close, Thome Estate, Nairobi, Kenya</span>
              </div>
              <div className="flex items-center space-x-3">
                <MapPin size={18} className="text-primary" />
                <span>Regional Office - KFA Building Along Geoffrey Kamau Avenue, next to Rubis Petrol Station, Kenya</span>
                </div>
              <div className="flex items-center space-x-3">
                <MapPin size={18} className="text-primary" />
                <span>Branch Office - Rongo, Migori, Kenya</span>
              </div>
            </div>
          </div>

          {/* Models */}
          <div>
            <h3 className="font-bold text-lg mb-4">Models</h3>
            <ul className="space-y-2">
              {footerLinks.models.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-bold text-lg mb-4">Company</h3>
            <ul className="space-y-2">
              {footerLinks.company.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-bold text-lg mb-4">Support</h3>
            <ul className="space-y-2">
              {footerLinks.support.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Social Links & Legal */}
        <div className="border-t border-border pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            {/* Social Media */}
            <div className="flex items-center space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="w-10 h-10 rounded-full bg-muted hover:bg-primary transition-all duration-300 flex items-center justify-center hover:scale-110 group"
                >
                  <social.icon
                    size={18}
                    className="text-foreground group-hover:text-primary-foreground transition-colors"
                  />
                </a>
              ))}
            </div>

            {/* Legal Links */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
              {footerLinks.legal.map((link, index) => (
                <span key={link.path} className="flex items-center">
                  <Link
                    to={link.path}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200"
                  >
                    {link.name}
                  </Link>
                  {index < footerLinks.legal.length - 1 && (
                    <span className="ml-4 text-muted-foreground">|</span>
                  )}
                </span>
              ))}
            </div>

            {/* Copyright */}
            <p className="text-sm text-muted-foreground">
              © {currentYear} Jolu Automobile Limited. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
