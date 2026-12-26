import React, { useRef, useState } from 'react';
import { Upload, Loader2, CheckCircle2, AlertCircle, Lock, Cloud } from 'lucide-react';
import { uploadFileToS3 } from '../../services/s3Upload';

export default function S3MediaUploader({
  token,
  scope = 'product-media',
  accept = 'image/*',
  multiple = false,
  entityId = '',
  entityType = '',
  label = 'Upload to Cloudflare R2',
  helperText = 'Direct encrypted upload to Cloudflare R2',
  compact = false,
  isPrivate = false,
  onUploaded
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  const [dragging, setDragging] = useState(false);

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;

    setError('');
    setDoneMsg('');
    setUploading(true);
    setProgress(0);

    try {
      const uploaded = [];
      for (let i = 0; i < files.length; i++) {
        const res = await uploadFileToS3({
          file: files[i],
          scope,
          token,
          entityId,
          entityType,
          onProgress: (pct) => {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            setProgress(overall);
          }
        });
        uploaded.push(res);
      }

      setDoneMsg(
        files.length === 1
          ? `Uploaded "${files[0].name}" to R2`
          : `Uploaded ${files.length} files to R2`
      );
      setTimeout(() => setDoneMsg(''), 3500);

      if (onUploaded) {
        onUploaded(multiple ? uploaded : uploaded[0]);
      }
    } catch (err) {
      setError(err.message || 'Upload to Cloudflare R2 failed');
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  if (compact) {
    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={(e) => processFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="px-3 py-2 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading {progress}%...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>{label}</span>
              </>
            )}
          </button>
          {isPrivate && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <Lock className="w-3 h-3" /> Private R2 Vault
            </span>
          )}
          {doneMsg && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" /> {doneMsg}
            </span>
          )}
        </div>
        {error && (
          <p className="text-[11px] text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => processFiles(e.target.files)}
        className="hidden"
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          processFiles(e.dataTransfer.files);
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-[#5B0868] bg-purple-50/70'
            : 'border-brand-gold/40 bg-[#FAF7F2]/70 hover:border-[#5B0868] hover:bg-purple-50/30'
        }`}
      >
        <div className="flex flex-col items-center gap-1.5">
          {uploading ? (
            <>
              <Loader2 className="w-5 h-5 text-[#5B0868] animate-spin" />
              <p className="text-xs font-bold text-[#5B0868]">Uploading directly to Cloudflare R2 ({progress}%)...</p>
              <div className="w-48 h-1.5 bg-gray-200 rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-[#5B0868] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5B0868] border border-purple-200 flex items-center justify-center">
                <Cloud className="w-4 h-4" />
              </div>
              <p className="text-xs font-bold text-gray-800">{label}</p>
              <p className="text-[11px] text-gray-500 flex items-center gap-1">
                {isPrivate && <Lock className="w-3 h-3 text-emerald-700" />}
                <span>{helperText}</span>
              </p>
            </>
          )}
        </div>
      </div>

      {doneMsg && (
        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{doneMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
