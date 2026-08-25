'use client';

import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  RotateCcw,
  RotateCw,
  Upload,
  X,
  ZoomIn,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import imageCompression from 'browser-image-compression';

import { fetchAvatarUploadSignature, saveAvatarUrl } from '@/lib/api';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface AvatarEditorProps {
  show: boolean;
  currentAvatarUrl?: string | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

/** Read a File as a data URL (for the cropper preview). */
function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Create the cropped image as a Blob from canvas. */
async function getCroppedBlob(
  imageSrc: string,
  pixelCrop: Area,
  rotation: number
): Promise<Blob> {
  const image = await createImageBitmap(await fetch(imageSrc).then((r) => r.blob()));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  const maxSize = Math.max(image.width, image.height);
  const safeArea = 2 * ((maxSize / 2) * Math.sqrt(2));

  canvas.width = safeArea;
  canvas.height = safeArea;

  // Translate to center, rotate, draw image
  ctx.translate(safeArea / 2, safeArea / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-safeArea / 2, -safeArea / 2);
  ctx.drawImage(image, safeArea / 2 - image.width / 2, safeArea / 2 - image.height / 2);

  // Extract the crop area
  const cropData = ctx.getImageData(
    pixelCrop.x + safeArea / 2 - image.width / 2,
    pixelCrop.y + safeArea / 2 - image.height / 2,
    pixelCrop.width,
    pixelCrop.height
  );

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  ctx.putImageData(cropData, 0, 0);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to create image blob'));
    }, 'image/jpeg', 0.9);
  });
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_MB = 5;

// ─── Component ─────────────────────────────────────────────────────────────────

export function AvatarEditor({ show, currentAvatarUrl, onClose, onSaved }: AvatarEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Image source for the cropper (data URL)
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');

  // Crop state
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // UI state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) loadFile(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    // Reset the input so the same file can be re-selected
    e.target.value = '';
  }

  async function loadFile(file: File) {
    setError('');
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`Image must be smaller than ${MAX_SIZE_MB}MB.`);
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setImageSrc(dataUrl);
    setFileName(file.name);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  }

  function handleClose() {
    if (uploading) return;
    setImageSrc(null);
    setError('');
    setSuccess(false);
    setUploadProgress(0);
    onClose();
  }

  function handleReset() {
    setImageSrc(null);
    setError('');
    setUploadProgress(0);
  }

  async function handleUpload() {
    if (!imageSrc || !croppedAreaPixels) return;
    setUploading(true);
    setError('');
    setUploadProgress(0);

    try {
      // 1. Crop to canvas blob
      setUploadProgress(10);
      const croppedBlob = await getCroppedBlob(imageSrc, croppedAreaPixels, rotation);

      // 2. Compress
      setUploadProgress(25);
      const compressedFile = await imageCompression(
        new File([croppedBlob], fileName || 'avatar.jpg', { type: 'image/jpeg' }),
        { maxSizeMB: 0.8, maxWidthOrHeight: 800, useWebWorker: true }
      );

      // 3. Get signed upload params from backend
      setUploadProgress(40);
      const params = await fetchAvatarUploadSignature();

      // 4. Upload directly to Cloudinary
      setUploadProgress(55);
      const formData = new FormData();
      formData.append('file', compressedFile);
      formData.append('api_key', params.api_key);
      formData.append('timestamp', String(params.timestamp));
      formData.append('signature', params.signature);
      formData.append('folder', params.folder);
      if (params.upload_preset) {
        formData.append('upload_preset', params.upload_preset);
      }

      const uploadRes = await fetch(params.upload_url, {
        method: 'POST',
        body: formData,
      });

      setUploadProgress(80);
      if (!uploadRes.ok) {
        const errData = await uploadRes.json().catch(() => ({}));
        const rawMessage = errData?.error?.message || 'Cloudinary upload failed.';
        if (rawMessage.includes('Request forbidden due to missing permissions') || uploadRes.status === 403) {
          throw new Error('Cloudinary 403: Please check API Key upload permissions or add CLOUDINARY_UPLOAD_PRESET to .env');
        }
        throw new Error(rawMessage);
      }

      const uploadData = await uploadRes.json();
      const cloudinaryUrl: string = uploadData.secure_url;

      // 5. Save URL to backend
      setUploadProgress(90);
      await saveAvatarUrl(cloudinaryUrl);

      // 6. Refresh user in auth context
      setUploadProgress(100);
      await onSaved();

      setSuccess(true);
      setTimeout(() => {
        handleClose();
      }, 1200);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Upload failed. Please try again.';
      setError(msg);
    } finally {
      setUploading(false);
    }
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center px-4 py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-editor-title"
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary-main/70">
                  Profile Picture
                </p>
                <h4 id="avatar-editor-title" className="mt-1 text-xl font-bold text-zinc-900">
                  {imageSrc ? 'Adjust Your Photo' : 'Upload Photo'}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={uploading}
                className="rounded-full border border-zinc-200 p-2 text-zinc-500 transition hover:border-zinc-300 hover:text-zinc-900 disabled:opacity-40"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-6 py-6">
              {/* ── No image selected: drop zone ── */}
              {!imageSrc && (
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={() => fileInputRef.current?.click()}
                  className="group flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-8 py-12 transition hover:border-primary-main hover:bg-primary-main/5"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-main/20 to-violet-500/20 transition group-hover:from-primary-main/30 group-hover:to-violet-500/30">
                    <Camera className="h-7 w-7 text-primary-main" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-zinc-800">Drop your photo here</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      or <span className="text-primary-main font-medium">browse to upload</span>
                    </p>
                    <p className="mt-2 text-xs text-zinc-400">JPEG, PNG, WebP · up to 5 MB</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                    id="avatar-file-input"
                  />
                </div>
              )}

              {/* ── Crop editor ── */}
              {imageSrc && (
                <>
                  {/* Cropper viewport */}
                  <div className="relative h-72 w-full overflow-hidden rounded-2xl bg-zinc-900">
                    <Cropper
                      image={imageSrc}
                      crop={crop}
                      zoom={zoom}
                      rotation={rotation}
                      aspect={1}
                      cropShape="round"
                      showGrid={false}
                      onCropChange={setCrop}
                      onZoomChange={setZoom}
                      onCropComplete={onCropComplete}
                      style={{
                        containerStyle: { borderRadius: '1rem' },
                        cropAreaStyle: {
                          border: '3px solid #6366f1',
                          boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
                        },
                      }}
                    />
                  </div>

                  {/* Controls */}
                  <div className="mt-5 space-y-4">
                    {/* Zoom */}
                    <div className="flex items-center gap-3">
                      <ZoomIn className="h-4 w-4 shrink-0 text-zinc-500" />
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.05}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-200 accent-primary-main"
                        aria-label="Zoom"
                      />
                      <span className="w-10 text-right text-xs font-medium text-zinc-500">
                        {zoom.toFixed(1)}×
                      </span>
                    </div>

                    {/* Rotate */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-zinc-600">Rotate</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRotation((r) => r - 90)}
                          className="flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          <RotateCcw className="h-4 w-4" />
                          −90°
                        </button>
                        <span className="min-w-[3rem] text-center text-sm font-semibold text-zinc-800">
                          {rotation}°
                        </span>
                        <button
                          type="button"
                          onClick={() => setRotation((r) => r + 90)}
                          className="flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          <RotateCw className="h-4 w-4" />
                          +90°
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Upload progress bar */}
                  {uploading && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-zinc-600">Uploading…</span>
                        <span className="text-xs font-semibold text-primary-main">{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-primary-main to-violet-500"
                          initial={{ width: 0 }}
                          animate={{ width: `${uploadProgress}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Success */}
                  {success && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Avatar saved successfully!
                    </motion.div>
                  )}
                </>
              )}

              {/* Error message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </motion.div>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between border-t border-zinc-200 px-6 py-4">
              <div className="flex items-center gap-2">
                {imageSrc && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={uploading}
                    className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                    Choose different
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={uploading}
                  className="rounded-2xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40"
                >
                  Cancel
                </button>
                {imageSrc && (
                  <button
                    type="button"
                    onClick={handleUpload}
                    disabled={uploading || success}
                    className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-main/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading…' : 'Save Photo'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
