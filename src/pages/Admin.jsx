import { useState, useEffect } from 'react';
import {
  isSupabaseConfigured,
  loginAdmin,
  logoutAdmin,
  getAdminUser,
  getProjects,
  addProject,
  updateProject,
  deleteProject,
  getCertificates,
  addCertificate,
  deleteCertificate,
  getProjectStation,
  COOKING_CATEGORIES,
} from '../lib/supabase';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  CloudUpload,
  Croissant,
  CupSoda,
  Flame,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Salad,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CertIcon, DishCategoryIcon } from '../components/Icons';
import { CUISINE_PRESETS, getCuisineMeta } from '../lib/cuisine';
import './Admin.css';

const CATEGORY_OPTIONS = [
  {
    id: 'Pastry',
    title: 'Pastry',
    description: 'Laminated doughs, tarts, cakes, cookies, and plated patisserie creations.',
    icon: Croissant,
  },
  {
    id: 'Hot Kitchen',
    title: 'Hot Kitchen',
    description: 'Savory mains, stir-fries, braises, sauces, and high-heat station plates.',
    icon: Flame,
  },
  {
    id: 'Cold Kitchen',
    title: 'Cold Kitchen',
    description: 'Garde manger salads, cold appetizers, dressings, and chilled dishes.',
    icon: Salad,
  },
  {
    id: 'Drinks',
    title: 'Drinks',
    description: 'Espresso craft, botanical mocktails, infusions, and signature beverages.',
    icon: CupSoda,
  },
];

function createEmptyIngredient() {
  return { name: '', quantity: '', unit: '' };
}

function createInitialFormState(station = 'Pastry') {
  return {
    type: station,
    title: '',
    category: '',
    description: '',
    tags: '',
    date: '',
    cuisine: '',
    minutes: '',
    prep_time: '',
    cook_time: '',
    difficulty: '',
    servings: '',
    image: '',
    gallery_images: [],
    ingredients: [createEmptyIngredient()],
    equipment: [''],
    tips: [''],
    // Pastry
    baking_temperature: '',
    pastry_type: '',
    texture: '',
    // Hot Kitchen
    cooking_method: '',
    spice_level: '',
    // Cold Kitchen
    preparation_method: '',
    // Drinks
    drink_type: '',
    // Shared Cold Kitchen & Drinks
    serving_temperature: '',
  };
}

function formStateFromProject(item) {
  const station = getProjectStation(item);
  const rawCategory = item.category && item.category !== station ? item.category : '';

  const ingredients =
    Array.isArray(item.ingredients) && item.ingredients.length > 0
      ? item.ingredients.map((ing) =>
          typeof ing === 'string'
            ? { name: ing, quantity: '', unit: '' }
            : {
                name: ing?.name || '',
                quantity: ing?.quantity ?? '',
                unit: ing?.unit || '',
              }
        )
      : [createEmptyIngredient()];

  const equipment =
    Array.isArray(item.equipment) && item.equipment.length > 0 ? [...item.equipment] : [''];
  const tips =
    Array.isArray(item.tips) && item.tips.length > 0 ? [...item.tips] : [''];

  return {
    type: station,
    title: item.title || '',
    category: rawCategory,
    description: item.description || '',
    tags: Array.isArray(item.tags) ? item.tags.join(', ') : '',
    date: item.date || '',
    cuisine: item.cuisine || '',
    minutes: item.minutes ?? '',
    prep_time: item.prep_time ?? '',
    cook_time: item.cook_time ?? '',
    difficulty: item.difficulty || '',
    servings: item.servings ?? '',
    image: item.image || '',
    gallery_images: Array.isArray(item.gallery_images) ? [...item.gallery_images] : [],
    ingredients,
    equipment,
    tips,
    baking_temperature: station === 'Pastry' ? item.baking_temperature ?? '' : '',
    pastry_type: station === 'Pastry' ? item.pastry_type || '' : '',
    texture: station === 'Pastry' ? item.texture || '' : '',
    cooking_method: station === 'Hot Kitchen' ? item.cooking_method || '' : '',
    spice_level: station === 'Hot Kitchen' ? item.spice_level || '' : '',
    preparation_method:
      station === 'Cold Kitchen' ? item.preparation_method || '' : '',
    drink_type: station === 'Drinks' ? item.drink_type || '' : '',
    serving_temperature:
      station === 'Cold Kitchen' || station === 'Drinks'
        ? item.serving_temperature || ''
        : '',
  };
}

function clearCategorySpecificFields(prevState, nextStation) {
  return {
    ...prevState,
    type: nextStation,
    baking_temperature: nextStation === 'Pastry' ? prevState.baking_temperature : '',
    pastry_type: nextStation === 'Pastry' ? prevState.pastry_type : '',
    texture: nextStation === 'Pastry' ? prevState.texture : '',
    cooking_method: nextStation === 'Hot Kitchen' ? prevState.cooking_method : '',
    spice_level: nextStation === 'Hot Kitchen' ? prevState.spice_level : '',
    preparation_method:
      nextStation === 'Cold Kitchen' ? prevState.preparation_method : '',
    drink_type: nextStation === 'Drinks' ? prevState.drink_type : '',
    serving_temperature:
      nextStation === 'Cold Kitchen' || nextStation === 'Drinks'
        ? prevState.serving_temperature
        : '',
  };
}

function ImageUploadField({ label, file, preview, onChange, onClear, promptText }) {
  return (
    <div>
      <label className="admin-label">{label}</label>
      <div className="admin-dropzone">
        <input type="file" accept="image/*" onChange={onChange} />
        <CloudUpload size={28} strokeWidth={1.5} color="var(--rose-400)" aria-hidden="true" />
        <p style={{ fontSize: '0.84rem', color: 'var(--mocha)', marginTop: '6px' }}>
          {file ? file.name : promptText}
        </p>
      </div>

      {preview && (
        <div className="admin-preview-wrap">
          <img src={preview} alt="Preview" className="admin-preview-img" />
          {onClear && (
            <button
              type="button"
              className="admin-preview-remove"
              onClick={onClear}
              aria-label="Hapus gambar"
              title="Hapus gambar"
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('dishes');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submittingLogin, setSubmittingLogin] = useState(false);

  // Dish list & mode ('list' | 'choose-category' | 'form')
  const [projects, setProjects] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [listError, setListError] = useState('');
  const [dishMode, setDishMode] = useState('list');
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(() => createInitialFormState('Pastry'));
  const [mainImageFile, setMainImageFile] = useState(null);
  const [mainImagePreview, setMainImagePreview] = useState('');
  const [newGalleryFiles, setNewGalleryFiles] = useState([]); // Array<{ file, preview }>
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [schemaNotice, setSchemaNotice] = useState('');
  const [submittingForm, setSubmittingForm] = useState(false);
  const [isCustomCuisine, setIsCustomCuisine] = useState(false);

  // Certificates state
  const [certs, setCerts] = useState([]);
  const [loadingCerts, setLoadingCerts] = useState(false);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certYear, setCertYear] = useState('');
  const [certIcon, setCertIcon] = useState('award');
  const [certFile, setCertFile] = useState(null);
  const [certPreview, setCertPreview] = useState('');
  const [certError, setCertError] = useState('');
  const [certSuccess, setCertSuccess] = useState('');
  const [submittingCert, setSubmittingCert] = useState(false);

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    setLoadingAuth(true);
    const currentUser = await getAdminUser();
    setUser(currentUser);
    setLoadingAuth(false);
    if (currentUser) {
      loadProjects();
      loadCertificates();
    }
  }

  async function loadProjects() {
    setLoadingData(true);
    setListError('');
    try {
      const list = await getProjects({ fallback: false });
      setProjects(list);
    } catch (err) {
      setListError(err.message || 'Gagal memuat daftar masakan.');
    } finally {
      setLoadingData(false);
    }
  }

  async function loadCertificates() {
    setLoadingCerts(true);
    const list = await getCertificates();
    setCerts(list);
    setLoadingCerts(false);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    setSubmittingLogin(true);

    try {
      const data = await loginAdmin(email, password);
      setUser(data.user);
      loadProjects();
      loadCertificates();
    } catch (err) {
      setLoginError(err.message || 'Gagal login. Cek kembali email & password.');
    } finally {
      setSubmittingLogin(false);
    }
  }

  async function handleLogout() {
    await logoutAdmin();
    setUser(null);
  }

  function startCreateFlow() {
    setFormError('');
    setFormSuccess('');
    setSchemaNotice('');
    setEditingId(null);
    setMainImageFile(null);
    setMainImagePreview('');
    setNewGalleryFiles([]);
    setDishMode('choose-category');
  }

  function selectCategoryForCreate(station) {
    setFormState(createInitialFormState(station));
    setIsCustomCuisine(false);
    setFormError('');
    setDishMode('form');
  }

  function startEditFlow(item) {
    setFormError('');
    setFormSuccess('');
    setSchemaNotice('');
    setEditingId(item.id);
    setFormState(formStateFromProject(item));
    const matchesPreset = CUISINE_PRESETS.some((p) => p.value === item.cuisine);
    setIsCustomCuisine(Boolean(item.cuisine && !matchesPreset));
    setMainImageFile(null);
    setMainImagePreview(item.image || '');
    setNewGalleryFiles([]);
    setDishMode('form');
  }

  function cancelDishForm() {
    setDishMode('list');
    setEditingId(null);
    setIsCustomCuisine(false);
    setFormError('');
    setMainImageFile(null);
    setMainImagePreview('');
    setNewGalleryFiles([]);
  }

  function updateField(name, value) {
    setFormState((prev) => ({ ...prev, [name]: value }));
  }

  function handleStationChange(nextStation) {
    if (nextStation === formState.type) return;
    setFormState((prev) => clearCategorySpecificFields(prev, nextStation));
  }

  function handleMainImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMainImageFile(file);
    setMainImagePreview(URL.createObjectURL(file));
  }

  function handleClearMainImage() {
    setMainImageFile(null);
    setMainImagePreview('');
    updateField('image', '');
  }

  function handleGalleryFilesChange(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const entries = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setNewGalleryFiles((prev) => [...prev, ...entries]);
    e.target.value = '';
  }

  function removeExistingGalleryImage(index) {
    setFormState((prev) => ({
      ...prev,
      gallery_images: prev.gallery_images.filter((_, idx) => idx !== index),
    }));
  }

  function removePendingGalleryFile(index) {
    setNewGalleryFiles((prev) => prev.filter((_, idx) => idx !== index));
  }

  // Dynamic Ingredients handlers
  function updateIngredient(index, key, value) {
    setFormState((prev) => {
      const updated = prev.ingredients.map((row, idx) =>
        idx === index ? { ...row, [key]: value } : row
      );
      return { ...prev, ingredients: updated };
    });
  }

  function addIngredientRow() {
    setFormState((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, createEmptyIngredient()],
    }));
  }

  function removeIngredientRow(index) {
    setFormState((prev) => {
      const filtered = prev.ingredients.filter((_, idx) => idx !== index);
      return {
        ...prev,
        ingredients: filtered.length > 0 ? filtered : [createEmptyIngredient()],
      };
    });
  }

  // Dynamic String List handlers (Equipment & Tips)
  function updateListItem(field, index, value) {
    setFormState((prev) => ({
      ...prev,
      [field]: prev[field].map((item, idx) => (idx === index ? value : item)),
    }));
  }

  function addListItem(field) {
    setFormState((prev) => ({
      ...prev,
      [field]: [...prev[field], ''],
    }));
  }

  function removeListItem(field, index) {
    setFormState((prev) => {
      const filtered = prev[field].filter((_, idx) => idx !== index);
      return {
        ...prev,
        [field]: filtered.length > 0 ? filtered : [''],
      };
    });
  }

  function validateDishForm() {
    if (!formState.title.trim()) {
      return 'Judul masakan wajib diisi.';
    }

    const numericFields = [
      { key: 'minutes', label: 'Total Minutes', min: 0 },
      { key: 'prep_time', label: 'Preparation Time', min: 0 },
      { key: 'cook_time', label: 'Cooking / Baking Time', min: 0 },
      { key: 'servings', label: 'Servings', min: 1 },
      { key: 'baking_temperature', label: 'Baking Temperature', min: 0 },
    ];

    for (const nf of numericFields) {
      const raw = formState[nf.key];
      if (raw !== '' && raw !== null && raw !== undefined) {
        const parsed = Number(raw);
        if (!Number.isInteger(parsed) || parsed < nf.min) {
          return `${nf.label} harus berupa angka bulat minimal ${nf.min}.`;
        }
      }
    }

    for (const row of formState.ingredients) {
      const hasQtyOrUnit = Boolean(String(row.quantity || '').trim() || String(row.unit || '').trim());
      if (hasQtyOrUnit && !String(row.name || '').trim()) {
        return 'Nama bahan pada daftar Ingredients tidak boleh kosong jika quantity/unit diisi.';
      }
    }

    return '';
  }

  async function handleSaveProject(e) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setSchemaNotice('');

    const validationError = validateDishForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmittingForm(true);

    try {
      const filesToUpload = newGalleryFiles.map((entry) => entry.file);
      const result = editingId
        ? await updateProject(editingId, formState, mainImageFile, filesToUpload)
        : await addProject(formState, mainImageFile, filesToUpload);

      if (result?.missingMigrationColumns) {
        setSchemaNotice(
          'Data utama tersimpan, tetapi kolom Cold Kitchen / Drinks (preparation_method, serving_temperature, drink_type) belum ada di Supabase. Jalankan file SQL migration di supabase/migrations/add_cold_drinks_columns.sql.'
        );
      }

      setFormSuccess(
        editingId
          ? `Berhasil memperbarui "${formState.title.trim()}".`
          : `Berhasil menambahkan "${formState.title.trim()}".`
      );
      setDishMode('list');
      setEditingId(null);
      setMainImageFile(null);
      setMainImagePreview('');
      setNewGalleryFiles([]);
      await loadProjects();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan project masakan.');
    } finally {
      setSubmittingForm(false);
    }
  }

  async function handleDelete(id, itemTitle) {
    if (!window.confirm(`Yakin ingin menghapus "${itemTitle}"?`)) return;

    try {
      await deleteProject(id);
      setFormSuccess(`"${itemTitle}" berhasil dihapus.`);
      loadProjects();
    } catch (err) {
      alert(`Gagal menghapus: ${err.message}`);
    }
  }

  // Certificate Handlers
  function handleCertFileChange(e) {
    const file = e.target.files?.[0];
    if (file) {
      setCertFile(file);
      setCertPreview(URL.createObjectURL(file));
    }
  }

  async function handleAddCertificate(e) {
    e.preventDefault();
    setCertError('');
    setCertSuccess('');

    if (!certTitle.trim()) {
      setCertError('Judul sertifikat wajib diisi!');
      return;
    }

    setSubmittingCert(true);

    try {
      await addCertificate(
        {
          title: certTitle.trim(),
          issuer: certIssuer.trim(),
          year: certYear.trim() || new Date().getFullYear().toString(),
          icon: certIcon,
        },
        certFile
      );

      setCertSuccess(`Berhasil menambahkan sertifikat "${certTitle}"!`);
      setCertTitle('');
      setCertIssuer('');
      setCertYear('');
      setCertFile(null);
      setCertPreview('');
      loadCertificates();
    } catch (err) {
      setCertError(err.message || 'Gagal menyimpan sertifikat.');
    } finally {
      setSubmittingCert(false);
    }
  }

  async function handleDeleteCert(id, itemTitle) {
    if (!window.confirm(`Yakin ingin menghapus sertifikat "${itemTitle}"?`)) return;

    try {
      await deleteCertificate(id);
      loadCertificates();
    } catch (err) {
      alert(`Gagal menghapus sertifikat: ${err.message}`);
    }
  }

  if (loadingAuth) {
    return (
      <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
        <p style={{ color: 'var(--mocha)', fontSize: '1.1rem' }}>Memuat Halaman Admin...</p>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="container admin-page">
        {!isSupabaseConfigured && (
          <div className="admin-banner">
            <div className="admin-banner-header">
              <AlertCircle size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>Supabase Belum Dikonfigurasi di .env</span>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '10px', color: 'var(--mocha)' }}>
              Halaman ini memerlukan <strong>VITE_SUPABASE_URL</strong> dan <strong>VITE_SUPABASE_ANON_KEY</strong> yang terdaftar di file <code>.env.local</code> atau Environment Variables.
            </p>
            <details style={{ fontSize: '0.84rem', color: 'var(--mocha)' }}>
              <summary style={{ cursor: 'pointer', fontWeight: '600' }}>Cara Menghubungkan ke Supabase</summary>
              <ol style={{ paddingLeft: '20px', marginTop: '8px', lineHeight: '1.8' }}>
                <li>Buat project di <a href="https://supabase.com" target="_blank" rel="noreferrer">Supabase.com</a>.</li>
                <li>Buat tabel <code>cooking_projects</code> di SQL Editor.</li>
                <li>Buat Storage Bucket bernama <code>dishes</code> (set ke Public).</li>
                <li>Buat akun User di menu <code>Authentication -&gt; Users</code>.</li>
                <li>Salin <strong>URL</strong> dan <strong>anon key</strong> ke file <code>.env.local</code>.</li>
              </ol>
            </details>
          </div>
        )}

        {!user ? (
          <div className="admin-card" style={{ maxWidth: '440px', margin: '40px auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '28px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                background: 'var(--rose-100)', color: 'var(--rose-500)',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '12px'
              }}>
                <Lock size={24} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <h2 className="section-title" style={{ fontSize: '1.8rem' }}>Admin <em>Login</em></h2>
              <p style={{ color: 'var(--mocha)', fontSize: '0.85rem' }}>Masuk untuk mengelola katalog masakan &amp; sertifikat</p>
            </div>

            {loginError && (
              <div className="admin-alert admin-alert--error">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label className="admin-label">Email Admin</label>
                <input
                  type="email"
                  className="admin-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@domain.com"
                  required
                />
              </div>

              <div>
                <label className="admin-label">Password</label>
                <input
                  type="password"
                  className="admin-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submittingLogin}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
              >
                {submittingLogin ? 'Proses Login...' : 'Masuk Dashboard'}
              </button>
            </form>
          </div>
        ) : (
          <div>
            {/* Header Dashboard */}
            <div className="admin-header-card">
              <div>
                <span className="section-label" style={{ marginBottom: '4px' }}>Dashboard Admin</span>
                <h2 style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)', color: 'var(--bark)' }}>
                  Selamat Datang, <em>{user.email}</em>
                </h2>
              </div>
              <button
                onClick={handleLogout}
                className="btn-outline"
                style={{ padding: '8px 20px', fontSize: '0.82rem' }}
              >
                <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="admin-tabs">
              <button
                type="button"
                onClick={() => setActiveTab('dishes')}
                className={activeTab === 'dishes' ? 'btn-primary' : 'btn-outline'}
                style={{ padding: '10px 22px', fontSize: '0.85rem' }}
              >
                <UtensilsCrossed size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Masakan ({projects.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('certificates')}
                className={activeTab === 'certificates' ? 'btn-primary' : 'btn-outline'}
                style={{ padding: '10px 22px', fontSize: '0.85rem' }}
              >
                <Award size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Sertifikat ({certs.length})</span>
              </button>
            </div>

            {activeTab === 'dishes' ? (
              <div>
                {formSuccess && dishMode === 'list' && (
                  <div className="admin-alert admin-alert--success">
                    <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>{formSuccess}</span>
                  </div>
                )}

                {schemaNotice && (
                  <div className="admin-alert admin-alert--warning">
                    <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>{schemaNotice}</span>
                  </div>
                )}

                {dishMode === 'list' && (
                  <div className="admin-card">
                    <div className="admin-list-header">
                      <div>
                        <h3 className="section-title" style={{ fontSize: '1.5rem', marginBottom: 0 }}>
                          Daftar <em>Masakan ({projects.length})</em>
                        </h3>
                      </div>
                      <div className="admin-list-actions">
                        <button
                          type="button"
                          onClick={loadProjects}
                          className="btn-outline"
                          style={{ padding: '9px 16px', fontSize: '0.82rem' }}
                          title="Refresh Data"
                        >
                          <RefreshCw size={14} strokeWidth={1.75} className={loadingData ? 'spin' : ''} aria-hidden="true" />
                          <span>Refresh</span>
                        </button>
                        <button
                          type="button"
                          onClick={startCreateFlow}
                          className="btn-primary"
                          style={{ padding: '10px 20px', fontSize: '0.84rem' }}
                        >
                          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                          <span>Add New Cooking</span>
                        </button>
                      </div>
                    </div>

                    {listError && (
                      <div className="admin-alert admin-alert--error">
                        <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>{listError}</span>
                      </div>
                    )}

                    {loadingData ? (
                      <p style={{ color: 'var(--mocha)' }}>Memuat data masakan...</p>
                    ) : projects.length === 0 ? (
                      <p style={{ color: 'var(--mocha)' }}>
                        Belum ada masakan di database. Klik <strong>Add New Cooking</strong> untuk menambahkan karya pertama.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {projects.map((item) => {
                          const station = getProjectStation(item);
                          return (
                            <div key={item.id} className="admin-row">
                              <div className="admin-row-info">
                                <div className="admin-row-thumb">
                                  {item.image ? (
                                    <img src={item.image} alt={item.title} />
                                  ) : (
                                    <DishCategoryIcon category={station} size={22} strokeWidth={1.75} />
                                  )}
                                </div>
                                <div>
                                  <h4 className="admin-row-title">{item.title}</h4>
                                  <div className="admin-row-meta">
                                    <span className="admin-row-cat">
                                      {item.category && item.category !== station
                                        ? `${station} / ${item.category}`
                                        : station}
                                    </span>
                                    {item.minutes && <span>{item.minutes} min</span>}
                                    {item.date && <span>{item.date}</span>}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => startEditFlow(item)}
                                  className="admin-icon-btn"
                                  title="Edit Masakan"
                                  aria-label={`Edit ${item.title}`}
                                >
                                  <Pencil size={17} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item.id, item.title)}
                                  className="admin-icon-btn admin-icon-btn--danger"
                                  title="Hapus Masakan"
                                  aria-label={`Hapus ${item.title}`}
                                >
                                  <Trash2 size={17} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {dishMode === 'choose-category' && (
                  <div className="admin-card">
                    <div className="admin-form-topbar">
                      <div>
                        <span className="section-label" style={{ marginBottom: '6px' }}>Step 1 of 2</span>
                        <h3 className="section-title" style={{ fontSize: '1.65rem', marginBottom: '4px' }}>
                          Pilih <em>Kategori Masakan</em>
                        </h3>
                        <p style={{ color: 'var(--mocha)', fontSize: '0.88rem' }}>
                          Pilih station kuliner terlebih dahulu untuk menyesuaikan atribut form yang relevan.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={cancelDishForm}
                        className="btn-outline"
                        style={{ padding: '9px 18px', fontSize: '0.82rem' }}
                      >
                        <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    </div>

                    <div className="category-picker-grid">
                      {CATEGORY_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className="category-choice-card"
                            onClick={() => selectCategoryForCreate(opt.id)}
                          >
                            <span className="category-choice-icon">
                              <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                            </span>
                            <div>
                              <div className="category-choice-title">{opt.title}</div>
                              <div className="category-choice-desc">{opt.description}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {dishMode === 'form' && (
                  <div className="admin-card">
                    <div className="admin-form-topbar">
                      <div>
                        <span className="section-label" style={{ marginBottom: '4px' }}>
                          {editingId ? 'Edit Cooking Project' : 'Step 2 of 2 · Create Cooking Project'}
                        </span>
                        <h3 className="section-title" style={{ fontSize: '1.6rem', marginBottom: 0 }}>
                          {editingId ? (
                            <>Edit <em>{formState.title || 'Project'}</em></>
                          ) : (
                            <>Tambah <em>{formState.type}</em></>
                          )}
                        </h3>
                      </div>

                      <div className="admin-station-switcher" role="group" aria-label="Kategori utama">
                        {COOKING_CATEGORIES.map((station) => (
                          <button
                            key={station}
                            type="button"
                            onClick={() => handleStationChange(station)}
                            className={`admin-station-chip ${formState.type === station ? 'active' : ''}`}
                          >
                            <DishCategoryIcon category={station} size={14} strokeWidth={1.75} />
                            <span>{station}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {formError && (
                      <div className="admin-alert admin-alert--error">
                        <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <form onSubmit={handleSaveProject} className="admin-form-sections">
                      {/* Section A: General Information */}
                      <div className="admin-form-section">
                        <div className="admin-form-section-title">General Information</div>
                        <div className="admin-grid-2">
                          <div>
                            <label className="admin-label">Title *</label>
                            <input
                              type="text"
                              className="admin-input"
                              value={formState.title}
                              onChange={(e) => updateField('title', e.target.value)}
                              placeholder="Contoh: Classic Pain au Chocolat"
                              required
                            />
                          </div>

                          <div>
                            <label className="admin-label">Category / Subcategory</label>
                            <input
                              type="text"
                              className="admin-input"
                              value={formState.category}
                              onChange={(e) => updateField('category', e.target.value)}
                              placeholder={`Default: ${formState.type} (opsional, misal: Viennoiserie)`}
                            />
                          </div>

                          <div className="admin-span-2">
                            <label className="admin-label">Description</label>
                            <textarea
                              rows={3}
                              className="admin-input"
                              style={{ resize: 'vertical' }}
                              value={formState.description}
                              onChange={(e) => updateField('description', e.target.value)}
                              placeholder="Ceritakan karakter rasa, teknik utama, dan inspirasi hidangan ini..."
                            />
                          </div>

                          <div>
                            <label className="admin-label">Tags (pisahkan dengan koma)</label>
                            <input
                              type="text"
                              className="admin-input"
                              value={formState.tags}
                              onChange={(e) => updateField('tags', e.target.value)}
                              placeholder="Laminated, Butter, French"
                            />
                          </div>

                          <div>
                            <label className="admin-label">Cuisine / Origin</label>
                            <div className="admin-cuisine-row">
                              <select
                                className="admin-input"
                                value={isCustomCuisine ? '__custom__' : formState.cuisine}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__custom__') {
                                    setIsCustomCuisine(true);
                                    if (CUISINE_PRESETS.some((p) => p.value === formState.cuisine)) {
                                      updateField('cuisine', '');
                                    }
                                  } else {
                                    setIsCustomCuisine(false);
                                    updateField('cuisine', val);
                                  }
                                }}
                              >
                                <option value="">Pilih Cuisine / Origin</option>
                                {CUISINE_PRESETS.map((preset) => (
                                  <option key={preset.value} value={preset.value}>
                                    {preset.value} ({preset.code})
                                  </option>
                                ))}
                                <option value="__custom__">Other (Custom)...</option>
                              </select>

                              {(() => {
                                const previewMeta = getCuisineMeta(formState.cuisine);
                                if (!previewMeta || !previewMeta.flagUrl) return null;
                                return (
                                  <div className="admin-cuisine-preview" title={previewMeta.label}>
                                    <img
                                      src={previewMeta.flagUrl}
                                      alt={previewMeta.label}
                                      className="admin-cuisine-flag"
                                    />
                                    <span>{previewMeta.code}</span>
                                  </div>
                                );
                              })()}
                            </div>

                            {isCustomCuisine && (
                              <input
                                type="text"
                                className="admin-input"
                                style={{ marginTop: '8px' }}
                                value={formState.cuisine}
                                onChange={(e) => updateField('cuisine', e.target.value)}
                                placeholder="Contoh: West Javanese, Fusion, Mediterranean"
                              />
                            )}
                          </div>

                          <div>
                            <label className="admin-label">Date</label>
                            <input
                              type="text"
                              className="admin-input"
                              value={formState.date}
                              onChange={(e) => updateField('date', e.target.value)}
                              placeholder="Contoh: March 2025"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Section B: Timing & Hero Statistics */}
                      <div className="admin-form-section">
                        <div className="admin-form-section-title">Duration &amp; Specifications</div>
                        <div className="admin-grid-3">
                          <div>
                            <label className="admin-label">Total Minutes</label>
                            <input
                              type="number"
                              min="0"
                              className="admin-input"
                              value={formState.minutes}
                              onChange={(e) => updateField('minutes', e.target.value)}
                              placeholder="Contoh: 45"
                            />
                          </div>

                          <div>
                            <label className="admin-label">Preparation Time (min)</label>
                            <input
                              type="number"
                              min="0"
                              className="admin-input"
                              value={formState.prep_time}
                              onChange={(e) => updateField('prep_time', e.target.value)}
                              placeholder="Contoh: 20"
                            />
                          </div>

                          <div>
                            <label className="admin-label">
                              {formState.type === 'Pastry' ? 'Baking Time (min)' : 'Cooking / Baking Time (min)'}
                            </label>
                            <input
                              type="number"
                              min="0"
                              className="admin-input"
                              value={formState.cook_time}
                              onChange={(e) => updateField('cook_time', e.target.value)}
                              placeholder="Contoh: 25"
                            />
                          </div>

                          <div>
                            <label className="admin-label">Difficulty</label>
                            <select
                              className="admin-input"
                              value={formState.difficulty}
                              onChange={(e) => updateField('difficulty', e.target.value)}
                            >
                              <option value="">Pilih tingkat kesulitan</option>
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                          </div>

                          <div>
                            <label className="admin-label">Servings</label>
                            <input
                              type="number"
                              min="1"
                              className="admin-input"
                              value={formState.servings}
                              onChange={(e) => updateField('servings', e.target.value)}
                              placeholder="Contoh: 4"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Section C: Conditional Category Fields */}
                      <div className="admin-form-section">
                        <div className="admin-form-section-title">
                          {formState.type} Specific Attributes
                        </div>

                        {formState.type === 'Pastry' && (
                          <div className="admin-grid-3">
                            <div>
                              <label className="admin-label">Baking Temperature (°C)</label>
                              <input
                                type="number"
                                min="0"
                                className="admin-input"
                                value={formState.baking_temperature}
                                onChange={(e) => updateField('baking_temperature', e.target.value)}
                                placeholder="Contoh: 190"
                              />
                            </div>
                            <div>
                              <label className="admin-label">Pastry Type</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.pastry_type}
                                onChange={(e) => updateField('pastry_type', e.target.value)}
                                placeholder="Contoh: Viennoiserie, Tart, Choux"
                              />
                            </div>
                            <div>
                              <label className="admin-label">Texture</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.texture}
                                onChange={(e) => updateField('texture', e.target.value)}
                                placeholder="Contoh: Flaky & Crisp, Creamy"
                              />
                            </div>
                          </div>
                        )}

                        {formState.type === 'Hot Kitchen' && (
                          <div className="admin-grid-2">
                            <div>
                              <label className="admin-label">Cooking Method</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.cooking_method}
                                onChange={(e) => updateField('cooking_method', e.target.value)}
                                placeholder="Contoh: Stir-fry, Braising, Pan-sear"
                              />
                            </div>
                            <div>
                              <label className="admin-label">Spice Level</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.spice_level}
                                onChange={(e) => updateField('spice_level', e.target.value)}
                                placeholder="Contoh: Mild, Medium, Spicy"
                              />
                            </div>
                          </div>
                        )}

                        {formState.type === 'Cold Kitchen' && (
                          <div className="admin-grid-2">
                            <div>
                              <label className="admin-label">Preparation Method</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.preparation_method}
                                onChange={(e) => updateField('preparation_method', e.target.value)}
                                placeholder="Contoh: Emulsifying, Curing, Tossing"
                              />
                            </div>
                            <div>
                              <label className="admin-label">Serving Temperature</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.serving_temperature}
                                onChange={(e) => updateField('serving_temperature', e.target.value)}
                                placeholder="Contoh: Chilled (4–6°C)"
                              />
                            </div>
                          </div>
                        )}

                        {formState.type === 'Drinks' && (
                          <div className="admin-grid-2">
                            <div>
                              <label className="admin-label">Drink Type</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.drink_type}
                                onChange={(e) => updateField('drink_type', e.target.value)}
                                placeholder="Contoh: Espresso Mocktail, Herbal Tea"
                              />
                            </div>
                            <div>
                              <label className="admin-label">Serving Temperature</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={formState.serving_temperature}
                                onChange={(e) => updateField('serving_temperature', e.target.value)}
                                placeholder="Contoh: Iced, Hot (65°C)"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Section D: Media */}
                      <div className="admin-form-section">
                        <div className="admin-form-section-title">Media &amp; Gallery</div>
                        <div className="admin-grid-2">
                          <ImageUploadField
                            label="Main Image"
                            file={mainImageFile}
                            preview={mainImagePreview}
                            onChange={handleMainImageChange}
                            onClear={handleClearMainImage}
                            promptText="Klik atau seret gambar utama ke sini (PNG, JPG, WEBP)"
                          />

                          <div>
                            <label className="admin-label">Gallery Images (opsional, multi foto)</label>
                            <div className="admin-dropzone">
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleGalleryFilesChange}
                              />
                              <CloudUpload size={28} strokeWidth={1.5} color="var(--rose-400)" aria-hidden="true" />
                              <p style={{ fontSize: '0.84rem', color: 'var(--mocha)', marginTop: '6px' }}>
                                Pilih satu atau beberapa foto tambahan untuk galeri
                              </p>
                            </div>

                            {(formState.gallery_images.length > 0 || newGalleryFiles.length > 0) && (
                              <div className="admin-gallery-grid">
                                {formState.gallery_images.map((url, idx) => (
                                  <div key={`existing-${idx}`} className="admin-gallery-item">
                                    <img src={url} alt={`Gallery ${idx + 1}`} />
                                    <button
                                      type="button"
                                      className="admin-preview-remove"
                                      onClick={() => removeExistingGalleryImage(idx)}
                                      aria-label="Hapus foto galeri"
                                    >
                                      <X size={13} strokeWidth={2} aria-hidden="true" />
                                    </button>
                                  </div>
                                ))}
                                {newGalleryFiles.map((entry, idx) => (
                                  <div key={`pending-${idx}`} className="admin-gallery-item">
                                    <img src={entry.preview} alt={`Upload baru ${idx + 1}`} />
                                    <button
                                      type="button"
                                      className="admin-preview-remove"
                                      onClick={() => removePendingGalleryFile(idx)}
                                      aria-label="Batalkan foto galeri"
                                    >
                                      <X size={13} strokeWidth={2} aria-hidden="true" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Section E: Ingredients */}
                      <div className="admin-form-section">
                        <div className="admin-form-section-title">Ingredients</div>
                        <div className="admin-dynamic-list">
                          {formState.ingredients.map((row, idx) => (
                            <div key={idx} className="admin-ingredient-row">
                              <input
                                type="text"
                                className="admin-input"
                                value={row.name}
                                onChange={(e) => updateIngredient(idx, 'name', e.target.value)}
                                placeholder="Ingredient name (misal: Unsalted Butter)"
                              />
                              <input
                                type="text"
                                className="admin-input"
                                value={row.quantity}
                                onChange={(e) => updateIngredient(idx, 'quantity', e.target.value)}
                                placeholder="Qty (250)"
                              />
                              <input
                                type="text"
                                className="admin-input"
                                value={row.unit}
                                onChange={(e) => updateIngredient(idx, 'unit', e.target.value)}
                                placeholder="Unit (gr, ml, pcs)"
                              />
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => removeIngredientRow(idx)}
                                aria-label="Hapus bahan"
                                title="Hapus bahan"
                              >
                                <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="admin-add-item-btn"
                            onClick={addIngredientRow}
                          >
                            <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                            <span>Add Ingredient</span>
                          </button>
                        </div>
                      </div>

                      {/* Section F: Equipment & Tips */}
                      <div className="admin-grid-2">
                        <div className="admin-form-section">
                          <div className="admin-form-section-title">Equipment</div>
                          <div className="admin-dynamic-list">
                            {formState.equipment.map((eq, idx) => (
                              <div key={idx} className="admin-list-item-row">
                                <input
                                  type="text"
                                  className="admin-input"
                                  value={eq}
                                  onChange={(e) => updateListItem('equipment', idx, e.target.value)}
                                  placeholder="Contoh: Stand Mixer, Pastry Brush"
                                />
                                <button
                                  type="button"
                                  className="admin-icon-btn admin-icon-btn--danger"
                                  onClick={() => removeListItem('equipment', idx)}
                                  aria-label="Hapus peralatan"
                                >
                                  <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              className="admin-add-item-btn"
                              onClick={() => addListItem('equipment')}
                            >
                              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                              <span>Add Equipment</span>
                            </button>
                          </div>
                        </div>

                        <div className="admin-form-section">
                          <div className="admin-form-section-title">Cooking Tips</div>
                          <div className="admin-dynamic-list">
                            {formState.tips.map((tip, idx) => (
                              <div key={idx} className="admin-list-item-row">
                                <input
                                  type="text"
                                  className="admin-input"
                                  value={tip}
                                  onChange={(e) => updateListItem('tips', idx, e.target.value)}
                                  placeholder="Contoh: Pastikan mentega tetap dingin saat laminasi"
                                />
                                <button
                                  type="button"
                                  className="admin-icon-btn admin-icon-btn--danger"
                                  onClick={() => removeListItem('tips', idx)}
                                  aria-label="Hapus tips"
                                >
                                  <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              className="admin-add-item-btn"
                              onClick={() => addListItem('tips')}
                            >
                              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                              <span>Add Tip</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="admin-form-footer">
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={cancelDishForm}
                          disabled={submittingForm}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn-primary"
                          disabled={submittingForm}
                        >
                          {submittingForm
                            ? 'Menyimpan...'
                            : editingId
                              ? 'Update Project'
                              : 'Save Project'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              /* Tab Sertifikat */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px' }}>
                <div className="admin-card">
                  <h3 className="section-title" style={{ fontSize: '1.5rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
                    <span>Tambah <em>Sertifikat Baru</em></span>
                  </h3>

                  <details style={{ fontSize: '0.82rem', color: 'var(--mocha)', marginBottom: '20px' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: '500' }}>
                      Info Tabel Supabase (jika belum dibuat)
                    </summary>
                    <p style={{ marginTop: '8px', lineHeight: '1.6' }}>
                      Pastikan tabel <code>certificates</code> sudah dibuat di Supabase dengan kolom: <code>title</code> (text), <code>issuer</code> (text), <code>year</code> (text), <code>icon</code> (text), dan <code>image</code> (text). Foto disimpan di bucket <code>dishes/certificates</code>.
                    </p>
                  </details>

                  {certError && (
                    <div className="admin-alert admin-alert--error">
                      <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>{certError}</span>
                    </div>
                  )}
                  {certSuccess && (
                    <div className="admin-alert admin-alert--success">
                      <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>{certSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleAddCertificate} className="admin-grid-2">
                    <div className="admin-span-2">
                      <label className="admin-label">Judul Sertifikat *</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={certTitle}
                        onChange={(e) => setCertTitle(e.target.value)}
                        placeholder="Contoh: ServSafe Food Handler Certification"
                        required
                      />
                    </div>

                    <div>
                      <label className="admin-label">Penerbit / Lembaga</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={certIssuer}
                        onChange={(e) => setCertIssuer(e.target.value)}
                        placeholder="Contoh: National Restaurant Association"
                      />
                    </div>

                    <div>
                      <label className="admin-label">Tahun</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={certYear}
                        onChange={(e) => setCertYear(e.target.value)}
                        placeholder="2025"
                      />
                    </div>

                    <div className="admin-span-2">
                      <label className="admin-label">Ikon Cadangan (jika tanpa foto)</label>
                      <select
                        className="admin-input"
                        value={certIcon}
                        onChange={(e) => setCertIcon(e.target.value)}
                      >
                        <option value="award">Award</option>
                        <option value="medal">Medal</option>
                        <option value="coffee">Barista / Coffee</option>
                        <option value="shield">Food Safety / Shield</option>
                        <option value="soup">Culinary / Soup</option>
                      </select>
                    </div>

                    <div className="admin-span-2">
                      <ImageUploadField
                        label="Upload Foto Sertifikat"
                        file={certFile}
                        preview={certPreview}
                        onChange={handleCertFileChange}
                        onClear={() => {
                          setCertFile(null);
                          setCertPreview('');
                        }}
                        promptText="Klik atau seret foto sertifikat ke sini (PNG, JPG, WEBP)"
                      />
                    </div>

                    <div className="admin-span-2" style={{ marginTop: '6px' }}>
                      <button
                        type="submit"
                        disabled={submittingCert}
                        className="btn-primary"
                        style={{ width: '100%', justifyContent: 'center' }}
                      >
                        {submittingCert ? 'Mengunggah & Menyimpan...' : 'Upload & Simpan Sertifikat'}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="admin-card">
                  <div className="admin-list-header">
                    <h3 className="section-title" style={{ fontSize: '1.5rem', marginBottom: 0 }}>
                      Daftar <em>Sertifikat ({certs.length})</em>
                    </h3>
                    <button
                      type="button"
                      onClick={loadCertificates}
                      className="btn-outline"
                      style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                      title="Refresh Data Sertifikat"
                    >
                      <RefreshCw size={14} strokeWidth={1.75} className={loadingCerts ? 'spin' : ''} aria-hidden="true" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {loadingCerts ? (
                    <p style={{ color: 'var(--mocha)' }}>Memuat data sertifikat...</p>
                  ) : certs.length === 0 ? (
                    <p style={{ color: 'var(--mocha)' }}>Belum ada sertifikat.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {certs.map((item) => (
                        <div key={item.id || item.title} className="admin-row">
                          <div className="admin-row-info">
                            <div className="admin-row-thumb" style={{ width: '56px', height: '42px' }}>
                              {item.image ? (
                                <img src={item.image} alt={item.title} />
                              ) : (
                                <CertIcon icon={item.icon} size={20} strokeWidth={1.75} />
                              )}
                            </div>
                            <div>
                              <h4 className="admin-row-title">{item.title}</h4>
                              <div className="admin-row-meta">
                                <span className="admin-row-cat">{item.issuer}</span>
                                {item.year && <span>{item.year}</span>}
                              </div>
                            </div>
                          </div>

                          {item.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteCert(item.id, item.title)}
                              className="admin-icon-btn admin-icon-btn--danger"
                              title="Hapus Sertifikat"
                            >
                              <Trash2 size={17} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: 'var(--mocha)', opacity: 0.7 }}>
                              Lokal
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
