import { supabase } from "../supabaseClient";

// Preview document
export const previewDocument = async (filePath) => {
  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(filePath, 60);

  if (error) throw new Error(error.message);

  if (data?.signedUrl) {
    window.open(data.signedUrl, "_blank");
  }
};

// Download document
export const downloadDocument = async (filePath, fileName) => {
  const { data, error } = await supabase.storage
    .from("documents")
    .download(filePath);

  if (error) throw new Error(error.message);

  const url = URL.createObjectURL(data);

  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
};

// Delete document
export const deleteDocument = async (docId, filePath) => {
  const { error: storageError } = await supabase.storage
    .from("documents")
    .remove([filePath]);

  if (storageError) throw new Error(storageError.message);

  const { error: dbError } = await supabase
    .from("documents")
    .delete()
    .eq("id", docId);

  if (dbError) throw new Error(dbError.message);
};