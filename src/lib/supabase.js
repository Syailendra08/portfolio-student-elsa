import { createClient } from '@supabase/supabase-js';
import { certificates as fallbackCertificates } from '../data/cookingData';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  '';

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-ref')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const COOKING_CATEGORIES = ['Pastry', 'Hot Kitchen', 'Cold Kitchen', 'Drinks'];

const OPTIONAL_MIGRATION_COLUMNS = [
  'preparation_method',
  'serving_temperature',
  'drink_type',
];

/**
 * Resolve the primary station ('Pastry' | 'Hot Kitchen' | 'Cold Kitchen' | 'Drinks')
 * safely for both newly created records and legacy rows where `type` defaulted to 'Hot Kitchen'.
 */
export function getProjectStation(project) {
  if (!project) return 'Pastry';
  if (COOKING_CATEGORIES.includes(project.category)) {
    return project.category;
  }
  if (COOKING_CATEGORIES.includes(project.type)) {
    return project.type;
  }
  return 'Pastry';
}

function toNullableText(value) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toNullableInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function toStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeIngredients(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') {
        const name = item.trim();
        return name ? { name, quantity: '', unit: '' } : null;
      }
      if (!item || typeof item !== 'object') return null;
      const name = String(item.name || '').trim();
      const quantity = String(item.quantity ?? '').trim();
      const unit = String(item.unit || '').trim();
      if (!name) return null;
      return { name, quantity, unit };
    })
    .filter(Boolean);
}

/**
 * Build a clean Supabase row for `public.cooking_projects`, enforcing NULL on
 * category-specific attributes that do not belong to the active station.
 */
export function buildCookingPayload(projectData, mainImageUrl, galleryUrls) {
  const station = COOKING_CATEGORIES.includes(projectData.type)
    ? projectData.type
    : 'Pastry';

  const subcategory = toNullableText(projectData.category);

  return {
    title: String(projectData.title || '').trim(),
    type: station,
    category: subcategory || station,
    emoji: toNullableText(projectData.emoji) || '',
    description: toNullableText(projectData.description),
    tags: toStringArray(projectData.tags),
    date:
      toNullableText(projectData.date) ||
      new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    image: toNullableText(mainImageUrl),
    gallery_images: Array.isArray(galleryUrls) ? galleryUrls.filter(Boolean) : [],
    minutes: toNullableInt(projectData.minutes),
    prep_time: toNullableInt(projectData.prep_time),
    cook_time: toNullableInt(projectData.cook_time),
    difficulty: toNullableText(projectData.difficulty),
    servings: toNullableInt(projectData.servings),
    cuisine: toNullableText(projectData.cuisine),
    ingredients: normalizeIngredients(projectData.ingredients),
    equipment: toStringArray(projectData.equipment),
    tips: toStringArray(projectData.tips),

    // Pastry specific
    baking_temperature:
      station === 'Pastry' ? toNullableInt(projectData.baking_temperature) : null,
    pastry_type:
      station === 'Pastry' ? toNullableText(projectData.pastry_type) : null,
    texture: station === 'Pastry' ? toNullableText(projectData.texture) : null,

    // Hot Kitchen specific
    cooking_method:
      station === 'Hot Kitchen' ? toNullableText(projectData.cooking_method) : null,
    spice_level:
      station === 'Hot Kitchen' ? toNullableText(projectData.spice_level) : null,

    // Cold Kitchen specific
    preparation_method:
      station === 'Cold Kitchen'
        ? toNullableText(projectData.preparation_method)
        : null,

    // Drinks specific
    drink_type:
      station === 'Drinks' ? toNullableText(projectData.drink_type) : null,

    // Shared Cold Kitchen & Drinks
    serving_temperature:
      station === 'Cold Kitchen' || station === 'Drinks'
        ? toNullableText(projectData.serving_temperature)
        : null,
  };
}

function isMissingColumnError(error) {
  if (!error || !error.message) return false;
  const msg = error.message.toLowerCase();
  return (
    OPTIONAL_MIGRATION_COLUMNS.some((col) => msg.includes(col)) &&
    (msg.includes('schema cache') || msg.includes('does not exist') || msg.includes('column'))
  );
}

async function runMutationWithMigrationFallback(mutateFn, payload) {
  const { data, error } = await mutateFn(payload);
  if (!error) {
    return { record: data?.[0] || null, missingMigrationColumns: false };
  }

  if (isMissingColumnError(error)) {
    const fallbackPayload = { ...payload };
    for (const col of OPTIONAL_MIGRATION_COLUMNS) {
      delete fallbackPayload[col];
    }
    const retry = await mutateFn(fallbackPayload);
    if (retry.error) {
      throw new Error(`Gagal menyimpan data: ${retry.error.message}`);
    }
    return { record: retry.data?.[0] || null, missingMigrationColumns: true };
  }

  throw new Error(`Gagal menyimpan data: ${error.message}`);
}

function isJwtError(error) {
  return Boolean(error?.message && error.message.toLowerCase().includes('jwt'));
}

async function runPublicReadWithJwtRecovery(queryFn) {
  const firstAttempt = await queryFn();
  if (!firstAttempt.error) {
    return firstAttempt.data;
  }

  if (isJwtError(firstAttempt.error) && supabase) {
    // Clear potentially stale or future-dated local auth session and retry with anon key
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // ignore signOut cleanup error
    }
    const retry = await queryFn();
    if (!retry.error) {
      return retry.data;
    }
    if (retry.error.message?.toLowerCase().includes('jwt issued at future')) {
      throw new Error(
        'JWT issued at future (periksa sinkronisasi jam sistem / Date & Time komputer atau restart Docker jika memakai Supabase lokal).'
      );
    }
    throw new Error(retry.error.message);
  }

  throw new Error(firstAttempt.error.message);
}

/**
 * Fetch all projects from Supabase `public.cooking_projects`.
 */
export async function getProjects() {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  try {
    const data = await runPublicReadWithJwtRecovery(() =>
      supabase
        .from('cooking_projects')
        .select('*')
        .order('id', { ascending: false })
    );
    return data || [];
  } catch (err) {
    throw new Error(`Gagal memuat data masakan: ${err.message}`);
  }
}

/**
 * Fetch a single project by ID from Supabase `public.cooking_projects`.
 */
export async function getProjectById(id) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  try {
    const data = await runPublicReadWithJwtRecovery(() =>
      supabase
        .from('cooking_projects')
        .select('*')
        .eq('id', id)
        .maybeSingle()
    );
    return data || null;
  } catch (err) {
    throw new Error(`Gagal memuat detail masakan: ${err.message}`);
  }
}

/**
 * Upload image to Supabase Storage bucket 'dishes'
 */
async function uploadImageToBucket(file, folder = '') {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase URL & Anon Key belum diatur di file .env');
  }

  const fileExt = file.name.split('.').pop();
  const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
  const filePath = folder ? `${folder}/${uniqueName}` : uniqueName;

  const { error: uploadError } = await supabase.storage
    .from('dishes')
    .upload(filePath, file, { cacheControl: '3600', upsert: true });

  if (uploadError) {
    console.error('Supabase Storage Error:', uploadError);
    throw new Error(
      `Upload gambar gagal: ${uploadError.message || 'Izin RLS Storage belum diatur atau bucket bermasalah.'}`
    );
  }

  const { data } = supabase.storage.from('dishes').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function uploadDishImage(file) {
  return uploadImageToBucket(file);
}

export async function uploadGalleryImages(files = []) {
  if (!files || files.length === 0) return [];
  return Promise.all(files.map((file) => uploadImageToBucket(file, 'gallery')));
}

export async function uploadCertificateImage(file) {
  return uploadImageToBucket(file, 'certificates');
}

/**
 * Insert a new project row into `public.cooking_projects`
 */
export async function addProject(projectData, mainImageFile, newGalleryFiles = []) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi!');
  }

  let mainImageUrl = projectData.image || '';
  if (mainImageFile) {
    mainImageUrl = await uploadDishImage(mainImageFile);
  }

  const uploadedGallery = await uploadGalleryImages(newGalleryFiles);
  const existingGallery = Array.isArray(projectData.gallery_images)
    ? projectData.gallery_images
    : [];
  const allGallery = [...existingGallery, ...uploadedGallery];

  const payload = buildCookingPayload(projectData, mainImageUrl, allGallery);

  return runMutationWithMigrationFallback(
    (row) => supabase.from('cooking_projects').insert([row]).select(),
    payload
  );
}

/**
 * Update an existing project row in `public.cooking_projects`
 */
export async function updateProject(id, projectData, mainImageFile, newGalleryFiles = []) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi!');
  }

  let mainImageUrl = projectData.image || '';
  if (mainImageFile) {
    mainImageUrl = await uploadDishImage(mainImageFile);
  }

  const uploadedGallery = await uploadGalleryImages(newGalleryFiles);
  const existingGallery = Array.isArray(projectData.gallery_images)
    ? projectData.gallery_images
    : [];
  const allGallery = [...existingGallery, ...uploadedGallery];

  const payload = buildCookingPayload(projectData, mainImageUrl, allGallery);

  return runMutationWithMigrationFallback(
    (row) => supabase.from('cooking_projects').update(row).eq('id', id).select(),
    payload
  );
}

/**
 * Delete a project from Supabase
 */
export async function deleteProject(id) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi!');
  }

  const { error } = await supabase
    .from('cooking_projects')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Gagal menghapus data: ${error.message}`);
  }

  return true;
}

/**
 * Fetch certificates from Supabase table `certificates`.
 * Falls back to local `cookingData.js` if Supabase is not configured, table does not exist, or is empty.
 */
export async function getCertificates() {
  if (!isSupabaseConfigured || !supabase) {
    return fallbackCertificates;
  }

  try {
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .order('id', { ascending: false });

    if (error || !data || data.length === 0) {
      return fallbackCertificates;
    }

    return data;
  } catch (err) {
    console.warn('[Supabase] Error fetching certificates, using fallback data:', err);
    return fallbackCertificates;
  }
}

/**
 * Insert a new certificate row to Supabase
 */
export async function addCertificate(certData, imageFile) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi!');
  }

  let imageUrl = certData.image || '';
  if (imageFile) {
    imageUrl = await uploadCertificateImage(imageFile);
  }

  const newRow = {
    title: certData.title,
    issuer: certData.issuer || '',
    year: certData.year || new Date().getFullYear().toString(),
    icon: certData.icon || 'award',
    image: imageUrl,
  };

  const { data, error } = await supabase
    .from('certificates')
    .insert([newRow])
    .select();

  if (error) {
    throw new Error(`Gagal menyimpan sertifikat: ${error.message}`);
  }

  return data[0];
}

/**
 * Delete a certificate from Supabase
 */
export async function deleteCertificate(id) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi!');
  }

  const { error } = await supabase
    .from('certificates')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Gagal menghapus sertifikat: ${error.message}`);
  }

  return true;
}

/**
 * Login Admin
 */
export async function loginAdmin(email, password) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi di .env!');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

/**
 * Logout Admin
 */
export async function logoutAdmin() {
  if (supabase) {
    await supabase.auth.signOut();
  }
}

/**
 * Get active user session
 */
export async function getAdminUser() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data?.user || null;
}
