import React, { useRef, useState } from 'react';
import {
  Save,
  UserCheck,
  Mail,
  IdCard,
  Building,
  GraduationCap,
  AlertCircle,
  Camera,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
  X,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { DEPARTMENTS, ROLES, YEARS_OF_STUDY, validateCollegeEmail } from '../config/authConfig';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const CROP_VIEW_SIZE = 224;
const OUTPUT_SIZE = 320;

export default function ProfilePage() {
  const { user, allowedDomains, updateProfile, uploadProfilePhoto, removeProfilePhoto } =
    useLibrary();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    institutionId: user?.institutionId || '',
    department: user?.department || DEPARTMENTS[0],
    role: user?.role || ROLES[0],
    yearOfStudy: user?.yearOfStudy || YEARS_OF_STUDY[0],
  });

  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Profile Photo Upload / Crop / Zoom / Reposition state
  const fileInputRef = useRef(null);
  const dragStartRef = useRef(null);
  const imgElementRef = useRef(null);

  const [photoError, setPhotoError] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState('');
  const [draftMime, setDraftMime] = useState('image/png');
  const [imgNaturalSize, setImgNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [photoBusy, setPhotoBusy] = useState(false);

  const handleSelectFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError('');

    const fileType = (file.type || '').toLowerCase();
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name || '');
    if (!ALLOWED_IMAGE_TYPES.has(fileType) && !extOk) {
      setPhotoError('Unsupported image format. Please choose a JPG, JPEG, PNG, or WEBP file.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setPhotoError('Image exceeds the 5 MB maximum size limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = String(evt.target?.result || '');
      if (!dataUrl) return;
      setDraftImageUrl(dataUrl);
      setDraftMime(fileType === 'image/jpeg' || fileType === 'image/jpg' ? 'image/jpeg' : fileType === 'image/webp' ? 'image/webp' : 'image/png');
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    reader.readAsDataURL(file);
  };

  const handleImageLoaded = (e) => {
    setImgNaturalSize({
      width: e.currentTarget.naturalWidth || 1,
      height: e.currentTarget.naturalHeight || 1,
    });
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    const limit = 110;
    setOffset({
      x: Math.max(-limit, Math.min(limit, dragStartRef.current.origX + dx)),
      y: Math.max(-limit, Math.min(limit, dragStartRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const cancelDraftPhoto = () => {
    setDraftImageUrl('');
    setPhotoError('');
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleSaveCroppedPhoto = async () => {
    const imgEl = imgElementRef.current;
    if (!imgEl || !imgNaturalSize.width || !imgNaturalSize.height) return;

    setPhotoBusy(true);
    setPhotoError('');

    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      // Compute cover-fit scale at zoom = 1 inside CROP_VIEW_SIZE, then scale up to OUTPUT_SIZE
      const baseScale = Math.max(
        CROP_VIEW_SIZE / imgNaturalSize.width,
        CROP_VIEW_SIZE / imgNaturalSize.height
      );
      const ratio = OUTPUT_SIZE / CROP_VIEW_SIZE;
      const drawWidth = imgNaturalSize.width * baseScale * zoom * ratio;
      const drawHeight = imgNaturalSize.height * baseScale * zoom * ratio;

      const centerX = OUTPUT_SIZE / 2 + offset.x * ratio;
      const centerY = OUTPUT_SIZE / 2 + offset.y * ratio;

      ctx.drawImage(
        imgEl,
        centerX - drawWidth / 2,
        centerY - drawHeight / 2,
        drawWidth,
        drawHeight
      );

      const outMime = draftMime === 'image/jpeg' ? 'image/jpeg' : draftMime === 'image/webp' ? 'image/webp' : 'image/png';
      const ext = outMime === 'image/jpeg' ? 'jpg' : outMime === 'image/webp' ? 'webp' : 'png';

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, outMime, 0.92));
      if (!blob) {
        setPhotoError('Unable to process cropped image.');
        setPhotoBusy(false);
        return;
      }

      const res = await uploadProfilePhoto(blob, `profile-photo.${ext}`);
      if (!res?.ok) {
        setPhotoError(res?.error || 'Upload failed.');
        setPhotoBusy(false);
        return;
      }

      setDraftImageUrl('');
    } catch {
      setPhotoError('Failed to save cropped image.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoBusy(true);
    setPhotoError('');
    const res = await removeProfilePhoto();
    if (!res?.ok) {
      setPhotoError(res?.error || 'Could not remove photo.');
    }
    setPhotoBusy(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavedNotice(false);

    if (!form.fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    const emailCheck = validateCollegeEmail(form.email, allowedDomains);
    if (!emailCheck.valid) {
      setError(emailCheck.message);
      return;
    }
    if (!form.institutionId.trim()) {
      setError('Student / Faculty ID is required.');
      return;
    }

    setError('');
    const res = await updateProfile({
      ...form,
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      institutionId: form.institutionId.trim().toUpperCase(),
      yearOfStudy: form.role === 'Faculty' ? 'Faculty / Lecturer' : form.yearOfStudy,
    });
    if (res && !res.ok) {
      setError(res.error || 'Could not save profile changes.');
      return;
    }
    setSavedNotice(true);
  };

  // Compute CSS preview dimensions matching canvas output
  const previewBaseScale =
    imgNaturalSize.width && imgNaturalSize.height
      ? Math.max(CROP_VIEW_SIZE / imgNaturalSize.width, CROP_VIEW_SIZE / imgNaturalSize.height)
      : 1;
  const previewWidth = imgNaturalSize.width * previewBaseScale * zoom;
  const previewHeight = imgNaturalSize.height * previewBaseScale * zoom;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header Summary Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            {user?.profilePhoto ? (
              <img
                src={user.profilePhoto}
                alt={`${form.fullName} profile`}
                className="h-20 w-20 shrink-0 rounded-full border-2 border-[#B79555] object-cover shadow-xs"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#1E3557] font-serif text-2xl font-bold text-[#E5CFA0]">
                {(form.fullName || 'U').slice(0, 1).toUpperCase()}
              </div>
            )}

            <div className="flex-1">
              <h2 className="font-serif text-xl font-bold text-[#1E3557]">{form.fullName}</h2>
              <p className="text-sm text-[#68737D]">
                {form.role} • {form.department}
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#263238]">
                <span className="inline-flex items-center gap-1 rounded bg-[#F5F6F4] px-2.5 py-1">
                  <Mail className="h-3.5 w-3.5 text-[#365B7D]" />
                  {form.email}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#F5F6F4] px-2.5 py-1">
                  <IdCard className="h-3.5 w-3.5 text-[#365B7D]" />
                  {form.institutionId}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#F5F6F4] px-2.5 py-1">
                  <GraduationCap className="h-3.5 w-3.5 text-[#365B7D]" />
                  {form.yearOfStudy}
                </span>
              </div>
            </div>
          </div>

          {/* Photo Controls (ONLY in My Profile) */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleSelectFile}
              className="hidden"
              aria-label="Select profile photo"
            />
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3557] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#365B7D] disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5 text-[#E5CFA0]" />
              {user?.profilePhoto ? 'Replace Photo' : 'Upload Photo'}
            </button>

            {user?.profilePhoto && (
              <button
                type="button"
                disabled={photoBusy}
                onClick={handleRemovePhoto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Photo
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[#68737D]">
          Accepted formats: JPG, JPEG, PNG, or WEBP (maximum 5 MB).
        </p>

        {photoError && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{photoError}</span>
          </div>
        )}

        {/* Interactive Crop, Zoom, Reposition & Preview Editor */}
        {draftImageUrl && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-[#F5F6F4]/70 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-base font-bold text-[#1E3557]">
                  Crop &amp; Reposition Profile Photo
                </h3>
                <p className="text-xs text-[#68737D]">
                  Drag the image or use the controls below to adjust crop and zoom before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={cancelDraftPhoto}
                className="rounded-md p-1 text-[#68737D] hover:bg-white hover:text-[#1E3557]"
                aria-label="Cancel photo edit"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-6 md:flex-row">
              {/* Interactive Crop Viewport */}
              <div className="flex flex-col items-center gap-2">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  style={{ width: CROP_VIEW_SIZE, height: CROP_VIEW_SIZE }}
                  className="relative cursor-grab overflow-hidden rounded-full border-2 border-[#1E3557] bg-white shadow-sm active:cursor-grabbing select-none touch-none"
                >
                  <img
                    ref={imgElementRef}
                    src={draftImageUrl}
                    alt="Crop preview"
                    onLoad={handleImageLoaded}
                    draggable={false}
                    style={{
                      width: previewWidth || CROP_VIEW_SIZE,
                      height: previewHeight || CROP_VIEW_SIZE,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      left: '50%',
                      top: '50%',
                      transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                    }}
                    className="pointer-events-none absolute"
                  />
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#68737D]">
                  <Move className="h-3 w-3 text-[#527C78]" />
                  Drag image to reposition
                </span>
              </div>

              {/* Zoom & Position Sliders + Actions */}
              <div className="w-full flex-1 space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#263238]">
                    <span className="inline-flex items-center gap-1">
                      <ZoomIn className="h-3.5 w-3.5 text-[#365B7D]" />
                      Zoom ({zoom.toFixed(2)}x)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        setOffset({ x: 0, y: 0 });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#365B7D] hover:text-[#1E3557]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
                      className="rounded border border-slate-300 bg-white p-1 text-[#1E3557] hover:bg-slate-50"
                      aria-label="Zoom out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.05"
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      aria-label="Zoom level"
                      className="flex-1 accent-[#1E3557]"
                    />
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                      className="rounded border border-slate-300 bg-white p-1 text-[#1E3557] hover:bg-slate-50"
                      aria-label="Zoom in"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#263238]">
                      Horizontal Position ({offset.x}px)
                    </label>
                    <input
                      type="range"
                      min="-110"
                      max="110"
                      value={offset.x}
                      onChange={(e) => setOffset((prev) => ({ ...prev, x: Number(e.target.value) }))}
                      className="w-full accent-[#527C78]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#263238]">
                      Vertical Position ({offset.y}px)
                    </label>
                    <input
                      type="range"
                      min="-110"
                      max="110"
                      value={offset.y}
                      onChange={(e) => setOffset((prev) => ({ ...prev, y: Number(e.target.value) }))}
                      className="w-full accent-[#527C78]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={handleSaveCroppedPhoto}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#527C78] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3f615e] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {photoBusy ? 'Saving Photo…' : 'Save Photo'}
                  </button>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={cancelDraftPhoto}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#263238] hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Editable Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#1E3557]">Edit Academic Profile</h3>
            <p className="text-xs text-[#68737D]">
              Updating your department or year immediately tailors your AI Recommendations.
            </p>
          </div>
          <Building className="h-5 w-5 text-[#B79555]" />
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-[#527C78]/40 bg-[#527C78]/10 px-3 py-2 text-xs font-medium text-[#3B5E5A]">
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>Profile changes saved.</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="mb-1 block text-xs font-semibold text-[#263238]">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="mb-1 block text-xs font-semibold text-[#263238]">
              College Email
            </label>
            <input
              id="prof-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <div>
            <label htmlFor="prof-id" className="mb-1 block text-xs font-semibold text-[#263238]">
              Student / Faculty ID
            </label>
            <input
              id="prof-id"
              type="text"
              value={form.institutionId}
              onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            />
          </div>

          <div>
            <label htmlFor="prof-role" className="mb-1 block text-xs font-semibold text-[#263238]">
              Role
            </label>
            <select
              id="prof-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-dept" className="mb-1 block text-xs font-semibold text-[#263238]">
              Department
            </label>
            <select
              id="prof-dept"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D]"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-year" className="mb-1 block text-xs font-semibold text-[#263238]">
              Year of Study
            </label>
            <select
              id="prof-year"
              value={form.role === 'Faculty' ? 'Faculty / Lecturer' : form.yearOfStudy}
              disabled={form.role === 'Faculty'}
              onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#365B7D] disabled:bg-slate-100"
            >
              {YEARS_OF_STUDY.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#365B7D]"
          >
            <Save className="h-4 w-4" />
            Save Profile Changes
          </button>
        </div>
      </form>
    </div>
  );
}
