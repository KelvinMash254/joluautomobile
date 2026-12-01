import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import joluLogo from "@/assets/jolu-logo.png";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const sections = [
    {
      title: "Vehicles",
      links: [
        { name: "New vehicles", path: "/models" },
        { name: "Used vehicles", path: "/used-cars" },
        { name: "Compare vehicles", path: "/compare" },
        { name: "Vehicle configurator", path: "/configurator" },
      ],
    },
    {
      title: "Jolu Automobile",
      links: [
        { name: "About us", path: "/about" },
        { name: "Car hire & leasing", path: "/car-hire" },
        { name: "Contact", path: "/contact" },
      ],
    },
    {
      title: "Customer",
      links: [
        { name: "Sign in", path: "/login" },
        { name: "Create an account", path: "/register" },
        { name: "Password help", path: "/password-reset" },
      ],
    },
  ];

  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container mx-auto grid gap-12 px-4 py-14 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,1fr)] lg:px-8">
        <div>
          <Link to="/" className="inline-block">
            <img src={joluLogo} alt="Jolu Automobile" className="h-14 w-auto" />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
            Vehicle sales, pre-owned inventory, and car hire services from Jolu Automobile in Kenya.
          </p>
          <address className="mt-6 space-y-3 text-sm not-italic">
            <a href="tel:+254705038679" className="flex items-start gap-3 hover:text-primary">
              <Phone size={18} className="mt-0.5 shrink-0 text-primary" />
              <span>+254 705 038 679<br />+254 743 682 700</span>
            </a>
            <a href="mailto:info@joluautomobile.com" className="flex items-center gap-3 hover:text-primary">
              <Mail size={18} className="shrink-0 text-primary" />
              <span>info@joluautomobile.com</span>
            </a>
            <p className="flex items-start gap-3">
              <MapPin size={18} className="mt-0.5 shrink-0 text-primary" />
              <span>Head office: Simba Close, Thome Estate, Nairobi, Kenya</span>
            </p>
          </address>
        </div>

        {sections.map((section) => (
          <nav key={section.title} aria-label={section.title}>
            <h2 className="mb-4 text-base font-bold">{section.title}</h2>
            <ul className="space-y-3">
              {section.links.map((link) => (
                <li key={link.path}>
                  <Link to={link.path} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border/30">
        <div className="container mx-auto flex flex-col gap-2 px-4 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© {currentYear} Jolu Automobile Limited. All rights reserved.</span>
          <Link to="/contact" className="hover:text-primary">Contact our team</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
