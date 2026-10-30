import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, X, Mail, Phone, Clock, MapPin, ExternalLink } from 'lucide-react';
import { Modal } from '../common/Modal';

export const Footer = () => {
  const [modalType, setModalType] = useState(null); // 'about' | 'contact' | null

  return (
    <>
      <footer className="w-full border-t border-gray-200/80 bg-white py-5 px-4 sm:px-6 select-none mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Brand (Left Column) */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-2xs transition-transform duration-150 group-hover:scale-105 shrink-0">
              <BookOpen className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-sm font-bold text-gray-900 tracking-tight leading-tight">
                BookNest
              </span>
              <span className="text-[10px] text-gray-500 font-medium">
                Institutional Library
              </span>
            </div>
          </Link>

          {/* Center Navigation Links (Matching Reference: Home, Catalogue, About, Contact) */}
          <nav className="flex items-center gap-6 text-xs font-semibold text-gray-600">
            <Link to="/" className="hover:text-blue-600 transition-colors">
              Home
            </Link>
            <Link to="/catalogue" className="hover:text-blue-600 transition-colors">
              Catalogue
            </Link>
            <button
              type="button"
              onClick={() => setModalType('about')}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setModalType('contact')}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Contact
            </button>
          </nav>

          {/* Right Social Icons (Matching Reference: GitHub, Facebook, Twitter, Instagram, LinkedIn) */}
          <div className="flex items-center gap-3.5 text-gray-400">
            {/* GitHub */}
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Repository"
              className="hover:text-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>

            {/* Facebook */}
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook Page"
              className="hover:text-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>

            {/* Twitter / X */}
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter Profile"
              className="hover:text-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>

            {/* Instagram */}
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Profile"
              className="hover:text-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2c2.717 0 3.056.01 4.122.06 1.065.05 1.79.217 2.428.465.66.254 1.216.598 1.772 1.153a4.908 4.908 0 011.153 1.772c.247.637.415 1.363.465 2.428.047 1.066.06 1.405.06 4.122 0 2.717-.01 3.056-.06 4.122-.05 1.065-.218 1.79-.465 2.428a4.883 4.883 0 01-1.153 1.772 4.915 4.915 0 01-1.772 1.153c-.637.247-1.363.415-2.428.465-1.066.047-1.405.06-4.122.06-2.717 0-3.056-.01-4.122-.06-1.065-.05-1.79-.218-2.428-.465a4.89 4.89 0 01-1.772-1.153 4.904 4.904 0 01-1.153-1.772c-.248-.637-.415-1.363-.465-2.428C2.013 15.056 2 14.717 2 12c0-2.717.01-3.056.06-4.122.05-1.066.217-1.79.465-2.428a4.88 4.88 0 011.153-1.772A4.897 4.897 0 015.45 2.525c.638-.248 1.362-.415 2.428-.465C8.944 2.013 9.283 2 12 2zm0 1.802c-2.67 0-2.987.01-4.042.059-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.055-.058 1.372-.058 4.04 0 2.67.01 2.988.058 4.043.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058 2.67 0 2.987-.01 4.04-.058.975-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.684.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.374.058-4.043 0-2.67-.01-2.986-.058-4.04-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.055-.048-1.372-.059-4.042-.059zm0 3.063a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm6.538-4.14a1.2 1.2 0 11-2.4 0 1.2 1.2 0 012.4 0z" />
              </svg>
            </a>

            {/* LinkedIn */}
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn Company"
              className="hover:text-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
              </svg>
            </a>
          </div>
        </div>
      </footer>

      {/* About Institutional Modal */}
      {modalType === 'about' && (
        <Modal
          isOpen={true}
          onClose={() => setModalType(null)}
          title="About BookNest Institutional Library"
          subtitle="University Library Holdings & Circulation System"
          maxWidth="max-w-lg"
        >
          <div className="space-y-4 text-xs text-gray-600 leading-relaxed">
            <p>
              BookNest is an academic institutional library platform engineered to deliver
              transparent bibliographic discovery, real-time physical copy verification, and
              role-separated circulation governance for members, librarians, and system administrators.
            </p>
            <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-900">Total Catalogued Titles:</span>
                <span className="font-mono font-bold text-blue-700">21 Titles</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-900">Total Archival Volumes:</span>
                <span className="font-mono font-bold text-gray-800">106 Copies</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-900">Disciplines Covered:</span>
                <span className="font-medium text-gray-700">7 Core Academic Fields</span>
              </div>
            </div>
            <p className="text-[11px] text-gray-500">
              Circulation desk services and physical reservations are managed through university campus credentials.
            </p>
          </div>
        </Modal>
      )}

      {/* Contact Institutional Modal */}
      {modalType === 'contact' && (
        <Modal
          isOpen={true}
          onClose={() => setModalType(null)}
          title="Contact Library Administration"
          subtitle="Institutional Help Desk & Research Support"
          maxWidth="max-w-md"
        >
          <div className="space-y-3.5 text-xs text-gray-600">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
              <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-900">Circulation Desk Hours</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Monday – Friday: 08:00 AM – 10:00 PM</p>
                <p className="text-[11px] text-gray-500">Saturday &amp; Sunday: 10:00 AM – 06:00 PM</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
              <Mail className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-900">Reference &amp; Archival Support</p>
                <p className="text-[11px] text-blue-700 font-medium mt-0.5">librarian@booknest.edu</p>
                <p className="text-[10px] text-gray-400">Response within 24 business hours</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-900">Campus Coordinates</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Central Library Building, Level 2</p>
                <p className="text-[11px] text-gray-500">University Campus Archive Wing</p>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};
