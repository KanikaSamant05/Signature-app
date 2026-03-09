import React from "react";
import { Link } from "react-router-dom";

function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white px-4">
      
      <h1 className="text-5xl font-bold mb-4">
        Welcome to SignatureApp
      </h1>

      <p className="text-lg max-w-xl text-center">
        Securely upload and sign documents online. No paperwork needed.
      </p>

      {/* Buttons Section */}
      <div className="mt-6 flex flex-wrap justify-center gap-4">


        <Link
          to="/dashboard"
          className="bg-orange-500 text-white px-5 py-2 rounded-lg font-semibold hover:bg-orange-600 transition"
        >
          Sign PDF
        </Link>

      </div>

    </div>
  );
}

export default Home;