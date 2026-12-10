import type { SupabaseClient } from "@supabase/supabase-js";
import type { Lesson, Mode } from "../types";

export type OneOffLessonInput = {
  tutorId: string;
  /** ISO UTC instant */
  startsAt: string;
  durationMinutes: number;
  mode: Mode;
  location?: string;
  gradefarmLink?: string;
  studentIds: string[];
  isTrial: boolean;
};

/**
 * Inserts a one-off lesson (no class, no scheduled_for) and its students; returns the lesson id.
 * There is no transaction across the two inserts, so if the students insert fails the lesson is deleted and the error thrown.
 */
export async function insertOneOffLesson(supabase: SupabaseClient, input: OneOffLessonInput): Promise<string> {
  const { data: lesson, error } = await supabase
    .from("lessons")
    .insert({
      class_id: null,
      scheduled_for: null,
      tutor_id: input.tutorId,
      starts_at: input.startsAt,
      duration_minutes: input.durationMinutes,
      mode: input.mode,
      location: input.location?.trim() || null,
      gradefarm_link: input.gradefarmLink?.trim() || null,
      is_trial: input.isTrial,
      status: "scheduled",
    })
    .select("id")
    .single();
  if (error || !lesson) throw error ?? new Error("Could not create the lesson");

  const ids = [...new Set(input.studentIds)];
  if (ids.length) {
    const { error: sErr } = await supabase.from("lesson_students").insert(ids.map((student_id) => ({ lesson_id: lesson.id, student_id })));
    if (sErr) {
      await supabase.from("lessons").delete().eq("id", lesson.id);
      throw sErr;
    }
  }
  return lesson.id as string;
}

export type UpcomingLesson = Lesson & { student_count: number };

/** Next lessons of a class from now, by starts_at, excluding cancelled ones. */
export async function listUpcomingLessons(supabase: SupabaseClient, classId: string, limit = 8): Promise<UpcomingLesson[]> {
  const { data, error } = await supabase
    .from("lessons")
    .select("*, lesson_students(student_id)")
    .eq("class_id", classId)
    .eq("status", "scheduled")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as (Lesson & { lesson_students: { student_id: string }[] })[]).map(({ lesson_students, ...l }) => ({
    ...l,
    student_count: lesson_students?.length ?? 0,
  }));
}
