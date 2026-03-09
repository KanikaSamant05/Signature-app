import { Link } from "react-router-dom";
import { useState, useContext, useEffect, useRef } from "react";
import { AuthContext } from "../context/authContext";
import { supabase } from "../supabaseClient";

function ProfileDropdown({ close }) {
  const { user, logout } = useContext(AuthContext);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        close();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, [close]);

  const [profile, setProfile] = useState(null);
  useEffect(() => {
  if (!user) return;

  const fetchProfile = async () => {
    const { data, error } = await supabase
      .from("users")
      .select("name")
      .eq("id", user.id)
      .single();

    if (!error) {
      setProfile(data);
    }
  };

  fetchProfile();
}, [user]);


  const avatarUrl = user?.user_metadata?.avatar_url;
 const username =
  profile?.name || "No username"

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-14 w-64 bg-white border border-gray-200 rounded-xl shadow-xl z-[100]"
    >
      {/* 🔹 Header Section */}
      <div className="flex flex-col items-center text-center p-5 border-b">
        
     
         <div className="w-16 h-16 rounded-full bg-indigo-600 text-white flex items-center justify-center font-semibold text-xl overflow-hidden mb-3">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="avatar"
              className="w-full h-full object-cover"
            />
          ) : (
            user?.email?.charAt(0).toUpperCase()
          )}
        </div>

        {/* Email */}
        <p className="text-sm font-semibold truncate w-full">
          {user?.email}
        </p>

        {/* Username */}
        <p className="text-xs text-gray-500 mt-1">
          {username}
        </p>
      </div>

      {/* 🔹 Menu Section */}
      <div className="p-2 space-y-1">
        <Link
          to="/profile"
          onClick={close}
          className="block px-3 py-2 rounded-md hover:bg-gray-100 transition"
        >
          Profile Settings
        </Link>

        <Link
          to="/dashboard"
          onClick={close}
          className="block px-3 py-2 rounded-md hover:bg-gray-100 transition"
        >
          Dashboard
        </Link>

        <button
          onClick={() => {
            logout();
            close();
          }}
          className="w-full text-left px-3 py-2 rounded-md text-red-600 hover:bg-red-50 transition cursor-pointer"
        >
          Logout
        </button>
      </div>
    </div>
  );
}

export default ProfileDropdown;