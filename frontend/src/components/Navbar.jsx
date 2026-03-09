import { useContext, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthContext } from "../context/authContext";
import ProfileDropdown from "./ProfileDropdown";

function Navbar() {
  const { user, loading } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
   const location = useLocation();
   useEffect(() => {
    setOpen(false);
  }, [location.pathname]);


  return (
    <nav className="bg-white shadow-md px-6 py-4 flex justify-between items-center relative z-50">
      
      <Link to="/" className="text-xl font-bold text-indigo-600">
        SignatureApp
      </Link>

      <div className="flex items-center space-x-4 relative">

        {/* ✅ IF USER IS LOGGED IN */}
        {user ? (
          <>
            {/* Avatar */}
            <div
              onClick={() => setOpen(!open)}
              className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center cursor-pointer font-semibold"
            >
              {user.email?.charAt(0).toUpperCase()}
            </div>

             {open && (
              <ProfileDropdown close={() => setOpen(false)} />
            )}
          </>
        ) : (
          /* ❌ IF USER IS NOT LOGGED IN */
          <>
            <Link
              to="/login"
              className="px-4 py-2 border rounded-md hover:bg-gray-100"
            >
              Login
            </Link>

            <Link
              to="/register"
              className="px-4 py-2 bg-black text-white rounded-md hover:bg-gray-800"
            >
              Create Account
            </Link>
          </>
        )}

      </div>
    </nav>
  );
}

export default Navbar;