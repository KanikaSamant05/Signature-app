import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/authContext";
import { supabase } from "../supabaseClient";
import { Link } from "react-router-dom";

function Profile() {
  const { user } = useContext(AuthContext);
  const [username, setUsername] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("users")
        .select("name")
        .eq("id", user.id)
        .single();

      if (data) {
        setUsername(data.name);
      }
    };

    fetchProfile();
  }, [user]);

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center px-4 sm:px-6 lg:px-8 py-10">
      <div className="w-full max-w-3xl bg-white shadow-xl rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl sm:text-2xl font-semibold mb-6 sm:mb-8">
          Profile Settings
        </h2>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 sm:p-6 mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 text-center sm:text-left">
            <div className="break-all">
              <p className="text-base sm:text-lg font-semibold">
                {username || "Loading..."}
              </p>

              <p className="text-sm text-gray-500 mt-1">
                {user?.email}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 sm:p-6 space-y-3 sm:space-y-4">
          <Link
            to="/change-password"
            className="block w-full bg-white border rounded-md px-4 py-3 hover:bg-gray-100 transition"
          >
            Change Password
          </Link>

          <Link
            to="/change-username"
            className="block w-full bg-white border rounded-md px-4 py-3 hover:bg-gray-100 transition"
          >
            Change Username
          </Link>

          <button className="w-full bg-red-500 text-white rounded-md px-4 py-3 hover:bg-red-600 transition">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}

export default Profile;