import { useState, useContext } from "react";
import { supabase } from "../supabaseClient";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";

function ChangeUsername() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [newUsername, setNewUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = async () => {
    setError("");

    if (!newUsername || !password) {
      setError("Please fill all fields.");
      return;
    }

    setLoading(true);

    try {
      // 🔐 Step 1: Verify password
      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: password,
        });

      if (loginError) {
        setError("Incorrect password.");
        setLoading(false);
        return;
      }

      // 📝 Step 2: Update username in users table
      const { error: updateError } = await supabase
        .from("users")
        .update({ name: newUsername }) // make sure column name is correct
        .eq("id", user.id);

      if (updateError) {
        setError("Failed to update username.");
        setLoading(false);
        return;
      }

      // 🚀 Step 3: Redirect to home page
      navigate("/");

    } catch (err) {
      setError("Something went wrong.");
    }

    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto mt-10 bg-white p-6 shadow rounded">
      <h2 className="text-lg font-semibold mb-4">
        Change Username
      </h2>

      <input
        type="text"
        placeholder="New Username"
        className="w-full border p-2 mb-3"
        value={newUsername}
        onChange={(e) => setNewUsername(e.target.value)}
      />

      <input
        type="password"
        placeholder="Confirm Password"
        className="w-full border p-2 mb-3"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && (
        <p className="text-red-500 text-sm mb-3">
          {error}
        </p>
      )}

      <button
        onClick={handleChange}
        disabled={loading}
        className="bg-indigo-600 text-white px-4 py-2 rounded w-full disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Updating..." : "Update Username"}
      </button>
    </div>
  );
}

export default ChangeUsername;