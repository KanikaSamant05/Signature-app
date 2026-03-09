import { supabase } from "../supabaseClient";

export const uploadDoc = async (file) => {

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const filePath = `${user.id}/${Date.now()}-${file.name}`;

  // Upload file to storage
  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(filePath, file);

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data, error } = await supabase
    .from("documents")
    .insert([
      {
        user_id: user.id,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        signature_status: "pending",
      },
    ])
    .select()      
    .single();     

  if (error) {
    throw new Error(error.message);
  }

  // return inserted document
  return data;
};