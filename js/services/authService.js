import { ADMIN_EMAIL, supabase } from "../config.js";
import { normalizeEmail } from "../utils/helpers.js";

async function insertMissingProfile(user) {
  const email = normalizeEmail(user.email);
  const { data: existingProfile, error: fetchError } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (fetchError) {
    throw fetchError;
  }

  if (existingProfile) {
    return existingProfile;
  }

  const { data: createdProfile, error: insertError } = await supabase
    .from("users")
    .insert({
      id: user.id,
      email,
      role: "user",
      approved: false,
    })
    .select()
    .single();

  if (insertError) {
    throw insertError;
  }

  return createdProfile;
}

export async function signUp({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
  });

  if (error) {
    throw error;
  }

  if (data.user) {
    await insertMissingProfile(data.user);
  }

  return data;
}

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizeEmail(email),
    password,
  });

  if (error) {
    throw error;
  }

  if (data.user) {
    await insertMissingProfile(data.user);
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session;
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
}

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function ensureProfile(user) {
  return insertMissingProfile(user);
}

export function isAdmin(profile, email) {
  return profile?.role === "admin" && normalizeEmail(email) === ADMIN_EMAIL;
}
