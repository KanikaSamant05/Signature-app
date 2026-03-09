import { createContext, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔹 Fetch profile from users table
  const fetchUserProfile = async (authUser) => {
    if (!authUser) {
      // console.log("No auth user");
      setUser(null);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("users")
      .select("name")
      .eq("id", authUser.id)
      .single();

    if (error) {
      console.error("Profile fetch error:", error);
      setUser({
        id: authUser.id,
        email: authUser.email,
        name: null,
      });
      setLoading(false);
      return;
    }

    setUser({
      id: authUser.id,
      email: authUser.email,
      name: data?.name || null,
    });

    setLoading(false);
  };

  useEffect(() => {
    // 🔹 Initial session check
    supabase.auth.getSession().then(({ data }) => {
      const authUser = data.session?.user ?? null;
      fetchUserProfile(authUser);
    });

    // 🔹 Listen for login/logout
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const authUser = session?.user ?? null;
        fetchUserProfile(authUser);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // 🔹 Sign Up
  const signUp = async (email, password, username) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    // Insert into users table
    const { error: insertError } = await supabase
      .from("users")
      .insert([
        {
          id: data.user.id,
          email: data.user.email,
          name: username,
        },
      ]);

    if (insertError) {
      console.error("Insert error:", insertError);
    }
  };

  // 🔹 Sign In
  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  };

  // 🔹 Logout
  const logout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
}