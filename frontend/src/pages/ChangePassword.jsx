import { useState, useContext } from "react";
import { supabase } from "../supabaseClient";
import { AuthContext } from "../context/authContext";

function ChangePassword() {
  const { user } = useContext(AuthContext);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = async () => {
    setError("");
    setSuccess("");

    if (!oldPassword || !newPassword) {
      setError("Please fill all fields.");
      return;
    }

    setLoading(true);

    try {
      // 🔐 Step 1: Re-authenticate user with old password
      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: oldPassword,
        });

      if (loginError) {
        setError("Old password is incorrect.");
        setLoading(false);
        return;
      }

      // 🔄 Step 2: Update to new password
      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }

      setSuccess("Password updated successfully!");
      setOldPassword("");
      setNewPassword("");
    } catch (err) {
      setError("Something went wrong.");
    }

    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto mt-10 bg-white p-6 shadow rounded">
      <h2 className="text-lg font-semibold mb-4">
        Change Password
      </h2>

      <input
        type="password"
        placeholder="Old Password"
        className="w-full border p-2 mb-3"
        value={oldPassword}
        onChange={(e) => setOldPassword(e.target.value)}
      />

      <input
        type="password"
        placeholder="New Password"
        className="w-full border p-2 mb-3"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
      />

      {error && (
        <p className="text-red-500 text-sm mb-3">
          {error}
        </p>
      )}

      {success && (
        <p className="text-green-600 text-sm mb-3">
          {success}
        </p>
      )}

      <button
        onClick={handleChange}
        disabled={loading}
        className="bg-indigo-600 text-white px-4 py-2 rounded w-full disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Updating..." : "Update Password"}
      </button>
    </div>
  );
}

export default ChangePassword;