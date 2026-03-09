import { supabase } from "../supabaseClient";

  //  UPDATE NAME
export const updateName = async (userId, name) => {
  const { error } = await supabase
    .from("users")
    .update({ name })
    .eq("id", userId);

  if (error) throw error;
};

  //  UPDATE EMAIL
export const updateEmail = async (email) => {
  const { error } = await supabase.auth.updateUser({
    email,
  });

  if (error) throw error;
};

  //  UPDATE PASSWORD
  //  (Requires session)
export const updatePassword = async (password) => {
  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) throw error;
};

  //  UPLOAD AVATAR
export const uploadAvatar = async (userId, file) => {
  const filePath = `${userId}.${file.name.split(".").pop()}`;

  const { error } = await supabase.storage
    .from("avatars")
    .upload(filePath, file, {
      upsert: true,
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from("avatars")
    .getPublicUrl(filePath);

  await supabase
    .from("users")
    .update({ avatar_url: data.publicUrl })
    .eq("id", userId);

  return data.publicUrl;
};


  //  DELETE ACCOUNT
export const deleteUserAccount = async (userId) => {
  await supabase.from("users").delete().eq("id", userId);
  await supabase.auth.signOut();
};