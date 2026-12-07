import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, Loader2, Check } from 'lucide-react';
import { StorageService } from '../../lib/storage';
import { useUploadProgress, UploadProgressBar } from '../UploadProgressBar';
import { AdminAvatarCropper } from './AdminAvatarCropper';
import { updateAdminProfile, type AdminRecord } from '../../lib/adminAuth';

interface AdminEditProfileModalProps {
  open: boolean;
  admin: AdminRecord | null;
  onClose: () => void;
  onSaved: (admin: AdminRecord) => void;
}

export const AdminEditProfileModal: React.FC<AdminEditProfileModalProps> = ({
  open,
  admin,
  onClose,
  onSaved,
}) => {
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const up = useUploadProgress();
  const uploading = up.active;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(admin?.display_name || '');
      setAvatarUrl(admin?.avatar_url || null);
      setError('');
      setSaved(false);
      setPendingFile(null);
    }
  }, [open, admin]);

  if (!open) return null;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WebP, etc.).');
      return;
    }
    setError('');
    // Open the crop step; the WebP conversion + upload happen on confirm.
    setPendingFile(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleCropConfirm = async (webpFile: File) => {
    setPendingFile(null);
    try {
      const url = await up.run('Processing photo…', (report) => StorageService.uploadImage(webpFile, 'avatars', report));
      setAvatarUrl(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    }
  };

  const handleSave = async () => {
    const user = StorageService.getActiveUser();
    if (!admin?.id || !user) {
      setError('Admin session not found. Please log in again.');
      return;
    }
    setSaving(true);
    setError('');
    const updated = await updateAdminProfile({ id: admin.id, email: admin.email }, {
      display_name: name.trim() || undefined,
      avatar_url: avatarUrl,
    });
    setSaving(false);
    if (!updated) {
      setError('Could not save profile. Please try again.');
      return;
    }
    setSaved(true);
    onSaved(updated);
    setTimeout(onClose, 700);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Edit admin profile"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white border border-[#E5E5EA] shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Edit Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Name */}
        <label htmlFor="admin-display-name" className="block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-1.5">
          Display Name
        </label>
        <input
          id="admin-display-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Asik Ikbal"
          maxLength={60}
          className="w-full h-10 px-3.5 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
        />

        {/* Avatar picker */}
        <div className="flex flex-col items-center gap-2 mt-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-label="Upload avatar"
            className="relative group w-20 h-20 rounded-full focus:outline-none focus:ring-2 focus:ring-[#007AFF]/50"
          >
            {avatarUrl?.trim() ? (
              <img
                src={avatarUrl.trim()}
                alt="Admin avatar"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-[#007AFF]/25"
              />
            ) : (
              <span className="w-20 h-20 rounded-full bg-[#007AFF]/12 ring-2 ring-[#007AFF]/25 flex items-center justify-center text-2xl font-bold text-[#007AFF]">
                {(name || admin?.email || 'A').charAt(0).toUpperCase()}
              </span>
            )}
            <span className="absolute inset-0 rounded-full bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              {uploading ? (
                <Loader2 className="w-5 h-5 text-white animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="w-5 h-5 text-white" aria-hidden="true" />
              )}
            </span>
          </button>
          <p className="text-[12px] text-[#6B7280] text-center">
            {uploading ? 'Uploading...' : 'Click the avatar to upload — crop, then saved as WebP'}
          </p>
          <UploadProgressBar {...up} tone="light" className="w-full" />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>

        {pendingFile && (
          <AdminAvatarCropper
            file={pendingFile}
            onCancel={() => setPendingFile(null)}
            onConfirm={handleCropConfirm}
          />
        )}

        {error && <p className="mt-2 text-[13px] text-[#FF3B30]">{error}</p>}

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || uploading}
          className="mt-4 w-full h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-60 text-[15px] font-semibold text-white flex items-center justify-center gap-2 transition-colors"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
          ) : saved ? (
            <Check className="w-4 h-4 text-white" aria-hidden="true" />
          ) : null}
          {saved ? 'Saved' : saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
};
