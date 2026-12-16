import React from 'react';
import { Link } from 'react-router-dom';
import { Car, Phone, Mail, MapPin, Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#171717] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-lg bg-[#E5091B] flex items-center justify-center">
                <Car className="w-5 h-5 text-white" strokeWidth={1.75} />
              </div>
              <div>
                <span className="font-bold text-lg text-white">CCCP</span>
                <span className="block text-[10px] uppercase tracking-wider text-slate-400">Complete Car Care Project</span>
              </div>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              Transparent, reliable, and technology-driven automotive servicing across certified service hubs.
            </p>
            <div className="flex items-center gap-3">
              {[Facebook, Instagram, Twitter, Linkedin].map((Icon, i) => (
                <a key={i} href="#social" className="p-2 rounded-lg bg-slate-800 hover:bg-[#E5091B] text-slate-300 hover:text-white transition-colors">
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-[#E5091B]">Home</Link></li>
              <li><Link to="/about" className="hover:text-[#E5091B]">About Us</Link></li>
              <li><Link to="/services" className="hover:text-[#E5091B]">Services</Link></li>
              <li><Link to="/centers" className="hover:text-[#E5091B]">Service Centers</Link></li>
              <li><Link to="/offers" className="hover:text-[#E5091B]">Offers & Packages</Link></li>
              <li><Link to="/franchise-register" className="hover:text-[#E5091B]">Become a Partner</Link></li>
              <li><Link to="/contact" className="hover:text-[#E5091B]">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Popular Services</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/services/srv-1" className="hover:text-[#E5091B]">General Car Service</Link></li>
              <li><Link to="/services/srv-2" className="hover:text-[#E5091B]">Periodic Maintenance</Link></li>
              <li><Link to="/services/srv-4" className="hover:text-[#E5091B]">AC Service & Repair</Link></li>
              <li><Link to="/services/srv-5" className="hover:text-[#E5091B]">Brake Service</Link></li>
              <li><Link to="/services/srv-7" className="hover:text-[#E5091B]">Wheel Alignment</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Customer Support</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5"><Phone className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5" /><span>1800-102-2227 (Toll Free)</span></li>
              <li className="flex items-start gap-2.5"><Mail className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5" /><span>support@cccpcarcare.com</span></li>
              <li className="flex items-start gap-2.5"><MapPin className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5" /><span>128, 12th Main Road, Indiranagar, Bengaluru 560038</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} CCCP – Complete Car Care Project. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/settings" className="hover:text-white">Privacy Policy</Link>
            <Link to="/settings" className="hover:text-white">Terms & Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
