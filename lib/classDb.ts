import { supabase } from "./supabase";

export type CourseRow = {
  id: string;
  code: string;
  name: string;
  units: number;
  lecturer: string;
  topics: string;
  textbook_available: boolean;
  textbook_title: string | null;
  textbook_price: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  whatsapp_number: string | null;
  sort_order: number;
};

export type CourseInput = {
  code: string;
  name: string;
  units: number;
  lecturer: string;
  topics: string;
  textbook_available: boolean;
  textbook_title: string | null;
  textbook_price: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  whatsapp_number: string | null;
  sort_order: number;
};

export type TimetableSlotRow = {
  id: string;
  day: string;
  time_slot: string;
  course_code: string;
  title: string;
  venue: string;
  sort_order: number;
};

export type TimetableSlotInput = {
  day: string;
  time_slot: string;
  course_code: string;
  title: string;
  venue: string;
  sort_order: number;
};

export type AnnouncementRow = {
  id: string;
  tag: string;
  published_date: string;
  title: string;
  description: string;
  featured: boolean;
};

export type PurchaseRow = {
  id?: string;
  course_code: string;
  student_name: string;
  matric_no: string;
  purchase_date: string;
  status: "pending" | "verified";
  collected?: boolean;
};

export type DepartmentInfoRow = {
  id: string;
  department_name: string;
  level_label: string;
  hod_name: string;
  hod_title: string;
};

export type CourseMaterialRow = {
  id: string;
  course_code: string;
  title: string;
  material_type: string;
  file_url: string;
  file_path: string;
  file_size_label: string | null;
  created_at: string;
};

function formatDbError(err: unknown): string {
  if (!err) return "Unknown error";
  if (err instanceof Error) {
    return `${err.name}: ${err.message}`;
  }
  if (typeof err === "object") {
    const e = err as {
      message?: unknown;
      code?: unknown;
      details?: unknown;
      hint?: unknown;
      status?: unknown;
      statusCode?: unknown;
    };
    const parts = [
      e.message ? `message=${String(e.message)}` : null,
      e.code ? `code=${String(e.code)}` : null,
      e.details ? `details=${String(e.details)}` : null,
      e.hint ? `hint=${String(e.hint)}` : null,
      e.status !== undefined ? `status=${String(e.status)}` : null,
      e.statusCode !== undefined ? `statusCode=${String(e.statusCode)}` : null,
    ].filter(Boolean);

    if (parts.length > 0) {
      return parts.join(" | ");
    }

    const keys = Object.getOwnPropertyNames(err);
    if (keys.length > 0) {
      return keys
        .map((k) => `${k}=${String((err as Record<string, unknown>)[k])}`)
        .join(" | ");
    }
  }

  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

export async function fetchCourses(): Promise<{
  data: CourseRow[];
  error: string | null;
}> {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .order("sort_order", { ascending: true, nullsFirst: false });

  if (error) {
    console.error("[CS100 DB] Failed fetching courses:", formatDbError(error));
    return { data: [], error: error.message || "Failed fetching courses" };
  }

  return { data: data ?? [], error: null };
}

export async function createCourse(
  input: CourseInput
): Promise<{ data: CourseRow | null; error: string | null }> {
  const { data, error } = await supabase
    .from("courses")
    .insert({
      ...input,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      lecturer: input.lecturer.trim(),
      topics: input.topics.trim(),
    })
    .select("*")
    .single();

  if (error) {
    console.error("[CS100 DB] Failed creating course:", formatDbError(error));
    return { data: null, error: error.message || "Failed creating course" };
  }

  return { data, error: null };
}

export async function updateCourse(
  id: string,
  input: Partial<CourseInput>
): Promise<{ data: CourseRow | null; error: string | null }> {
  const payload = {
    ...input,
    ...(input.code !== undefined
      ? { code: input.code.trim().toUpperCase() }
      : {}),
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.lecturer !== undefined ? { lecturer: input.lecturer.trim() } : {}),
    ...(input.topics !== undefined ? { topics: input.topics.trim() } : {}),
  };

  const { data, error } = await supabase
    .from("courses")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("[CS100 DB] Failed updating course:", formatDbError(error));
    return { data: null, error: error.message || "Failed updating course" };
  }

  return { data, error: null };
}

export async function deleteCourse(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("courses").delete().eq("id", id);

  if (error) {
    console.error("[CS100 DB] Failed deleting course:", formatDbError(error));
    return { error: error.message || "Failed deleting course" };
  }

  return { error: null };
}

export async function fetchTimetableSlots(): Promise<TimetableSlotRow[]> {
  const { data, error } = await supabase
    .from("timetable_slots")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error(
      "[CS100 DB] Failed fetching timetable_slots:",
      formatDbError(error)
    );
    return [];
  }

  return data ?? [];
}

export async function createTimetableSlot(
  input: TimetableSlotInput
): Promise<{ data: TimetableSlotRow | null; error: string | null }> {
  const { data, error } = await supabase
    .from("timetable_slots")
    .insert({
      ...input,
      day: input.day.trim(),
      time_slot: input.time_slot.trim(),
      course_code: input.course_code.trim().toUpperCase(),
      title: input.title.trim(),
      venue: input.venue.trim(),
    })
    .select("*")
    .single();

  if (error) {
    console.error(
      "[CS100 DB] Failed creating timetable slot:",
      formatDbError(error)
    );
    return {
      data: null,
      error: error.message || "Failed creating timetable slot",
    };
  }

  return { data, error: null };
}

export async function updateTimetableSlot(
  id: string,
  input: Partial<TimetableSlotInput>
): Promise<{ data: TimetableSlotRow | null; error: string | null }> {
  const payload = {
    ...input,
    ...(input.day !== undefined ? { day: input.day.trim() } : {}),
    ...(input.time_slot !== undefined
      ? { time_slot: input.time_slot.trim() }
      : {}),
    ...(input.course_code !== undefined
      ? { course_code: input.course_code.trim().toUpperCase() }
      : {}),
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
  };

  const { data, error } = await supabase
    .from("timetable_slots")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error(
      "[CS100 DB] Failed updating timetable slot:",
      formatDbError(error)
    );
    return {
      data: null,
      error: error.message || "Failed updating timetable slot",
    };
  }

  return { data, error: null };
}

export async function deleteTimetableSlot(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("timetable_slots")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(
      "[CS100 DB] Failed deleting timetable slot:",
      formatDbError(error)
    );
    return { error: error.message || "Failed deleting timetable slot" };
  }

  return { error: null };
}

export async function fetchAnnouncements(): Promise<AnnouncementRow[]> {
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error(
      "[CS100 DB] Failed fetching announcements:",
      formatDbError(error)
    );
    return [];
  }

  return data ?? [];
}

export async function createAnnouncement(input: {
  tag: string;
  published_date: string;
  title: string;
  description: string;
  featured: boolean;
}): Promise<{ data: AnnouncementRow | null; error: string | null }> {
  const { data, error } = await supabase
    .from("announcements")
    .insert(input)
    .select("*")
    .single();

  if (error) {
    console.error(
      "[CS100 DB] Failed creating announcement:",
      formatDbError(error)
    );
    return {
      data: null,
      error: error.message || "Failed creating announcement",
    };
  }

  return { data, error: null };
}

export async function deleteAnnouncement(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("announcements").delete().eq("id", id);

  if (error) {
    console.error(
      "[CS100 DB] Failed deleting announcement:",
      formatDbError(error)
    );
    return { error: error.message || "Failed deleting announcement" };
  }

  return { error: null };
}

export async function fetchPurchases(): Promise<PurchaseRow[]> {
  const { data, error } = await supabase
    .from("textbook_purchases")
    .select(
      "id, course_code, student_name, matric_no, purchase_date, status, collected"
    )
    .order("created_at", { ascending: true });

  if (error) {
    console.error(
      "[CS100 DB] Failed fetching purchases:",
      formatDbError(error)
    );
    return [];
  }

  return (data ?? []).map((row) => ({
    ...row,
    status: row.status === "verified" ? "verified" : "pending",
    collected: Boolean(row.collected),
  }));
}

export async function updatePurchaseStatus(
  id: string,
  status: "pending" | "verified"
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("textbook_purchases")
    .update({ status })
    .eq("id", id);

  if (error) {
    console.error(
      "[CS100 DB] Failed updating purchase status:",
      formatDbError(error)
    );
    return { error: error.message || "Failed updating purchase status" };
  }

  return { error: null };
}

export async function updatePurchaseCollected(
  id: string,
  collected: boolean
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("textbook_purchases")
    .update({ collected })
    .eq("id", id);

  if (error) {
    console.error(
      "[CS100 DB] Failed updating textbook collection status:",
      formatDbError(error)
    );
    return {
      error: error.message || "Failed updating textbook collection status",
    };
  }

  return { error: null };
}

export async function deletePurchase(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("textbook_purchases")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("[CS100 DB] Failed deleting purchase:", formatDbError(error));
    return { error: error.message || "Failed deleting purchase" };
  }

  return { error: null };
}


export async function fetchDepartmentInfo(): Promise<DepartmentInfoRow | null> {
  const { data, error } = await supabase
    .from("department_info")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(
      "[CS100 DB] Failed fetching department_info:",
      formatDbError(error)
    );
    return null;
  }

  return data;
}

export async function fetchCourseMaterials(): Promise<CourseMaterialRow[]> {
  const { data, error } = await supabase
    .from("course_materials")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(
      "[CS100 DB] Failed fetching course_materials:",
      formatDbError(error)
    );
    return [];
  }

  return data ?? [];
}

export async function uploadCourseMaterialPdf(params: {
  file: File;
  courseCode: string;
  title: string;
  materialType: string;
}): Promise<{ data: CourseMaterialRow | null; error: string | null }> {
  const { file, courseCode, title, materialType } = params;
  const cleanCode = courseCode.trim().toUpperCase();
  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${cleanCode.replace(/\s+/g, "-")}/${Date.now()}-${safeFileName}`;

  const { error: uploadError } = await supabase.storage
    .from("course-materials")
    .upload(filePath, file, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    console.error(
      "[CS100 Storage] PDF upload failed:",
      formatDbError(uploadError)
    );
    return { data: null, error: uploadError.message || "PDF upload failed" };
  }

  const { data: urlData } = supabase.storage
    .from("course-materials")
    .getPublicUrl(filePath);

  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  const fileSizeLabel =
    file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${sizeMb} MB`;

  const { data: inserted, error: insertError } = await supabase
    .from("course_materials")
    .insert({
      course_code: cleanCode,
      title: title.trim(),
      material_type: materialType.trim() || "PDF Note",
      file_url: urlData.publicUrl,
      file_path: filePath,
      file_size_label: fileSizeLabel,
    })
    .select("*")
    .single();

  if (insertError) {
    console.error(
      "[CS100 DB] Failed saving material metadata:",
      formatDbError(insertError)
    );
    return {
      data: null,
      error: insertError.message || "Failed saving material metadata",
    };
  }

  return { data: inserted, error: null };
}

export async function deleteCourseMaterial(
  material: CourseMaterialRow
): Promise<{ error: string | null }> {
  if (material.file_path) {
    const { error: storageError } = await supabase.storage
      .from("course-materials")
      .remove([material.file_path]);

    if (storageError) {
      console.error(
        "[CS100 Storage] Failed removing PDF file:",
        formatDbError(storageError)
      );
      return {
        error: storageError.message || "Failed removing PDF file",
      };
    }
  }

  const { error: dbError } = await supabase
    .from("course_materials")
    .delete()
    .eq("id", material.id);

  if (dbError) {
    console.error(
      "[CS100 DB] Failed deleting course_materials row:",
      formatDbError(dbError)
    );
    return { error: dbError.message || "Failed deleting course_materials row" };
  }

  return { error: null };
}

