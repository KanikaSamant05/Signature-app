// src/components/Footer.jsx
import React from "react";
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";

function Footer() {
  return (
    <footer className="bg-gray-950 text-gray-400 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-6 py-12">

        <div className="grid md:grid-cols-4 gap-10">

          {/* Brand Section */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-4">
              SignatureApp
            </h2>
            <p className="text-sm leading-relaxed">
              A secure digital signature platform designed to help businesses
              and individuals sign, manage, and share documents effortlessly.
            </p>
          </div>

          {/* Product Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">
              Product
            </h3>
            <ul className="space-y-2 text-sm">
              <li className="hover:text-white cursor-pointer transition">
                Features
              </li>
              <li className="hover:text-white cursor-pointer transition">
                Pricing
              </li>
              <li className="hover:text-white cursor-pointer transition">
                Dashboard
              </li>
              <li className="hover:text-white cursor-pointer transition">
                Security
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-white font-semibold mb-4">
              Legal
            </h3>
            <ul className="space-y-2 text-sm">
              <li className="hover:text-white cursor-pointer transition">
                Privacy Policy
              </li>
              <li className="hover:text-white cursor-pointer transition">
                Terms of Service
              </li>
              <li className="hover:text-white cursor-pointer transition">
                Cookie Policy
              </li>
            </ul>
          </div>

          {/* Contact + Social */}
          <div>
            <h3 className="text-white font-semibold mb-4">
              Contact
            </h3>
            <p className="text-sm">support@signatureapp.com</p>
            <p className="text-sm mt-2">India</p>

            <div className="flex space-x-4 mt-4 text-xl">
              <FaGithub className="hover:text-white cursor-pointer transition" />
              <FaLinkedin className="hover:text-white cursor-pointer transition" />
              <FaTwitter className="hover:text-white cursor-pointer transition" />
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-10 pt-6 text-sm text-center">
          © {new Date().getFullYear()} SignatureApp. All rights reserved.
        </div>

      </div>
    </footer>
  );
}

export default Footer;