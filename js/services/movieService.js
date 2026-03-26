import { supabase } from "../config.js";
import { normalizeMovieTitle } from "../utils/helpers.js";

export async function getMovies() {
  const { data, error } = await supabase
    .from("movies")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function addMovie(title) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw userError;
  }

  if (!user) {
    throw new Error("You must be signed in to add a movie.");
  }

  const { data, error } = await supabase
    .from("movies")
    .insert({
      user_id: user.id,
      title: normalizeMovieTitle(title),
      watched: false,
      watched_on: null,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateMovieStatus(movie) {
  const nextWatched = !movie.watched;
  const { data, error } = await supabase
    .from("movies")
    .update({
      watched: nextWatched,
      watched_on: nextWatched ? new Date().toISOString() : null,
    })
    .eq("id", movie.id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteMovie(movieId) {
  const { error } = await supabase.from("movies").delete().eq("id", movieId);

  if (error) {
    throw error;
  }
}
