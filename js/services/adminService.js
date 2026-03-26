import { supabase } from "../config.js";

export async function getPendingUsers() {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("approved", false)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getApprovedUsers() {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("approved", true)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function approveUser(userId) {
  const { data, error } = await supabase
    .from("users")
    .update({ approved: true })
    .eq("id", userId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}
