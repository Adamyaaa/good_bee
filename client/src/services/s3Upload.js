export async function getStorageStatus() {
  const res = await fetch('/api/v1/storage/status');
  if (!res.ok) {
    throw new Error('Failed to check S3 storage status');
  }
  return res.json();
}

export async function listS3Assets({ scope = '', token } = {}) {
  const qs = scope && scope !== 'ALL' ? `?scope=${encodeURIComponent(scope)}` : '';
  const res = await fetch(`/api/v1/storage/assets${qs}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load S3 media library');
  }
  return data.assets || [];
}

export async function deleteS3Asset(id, token) {
  const res = await fetch(`/api/v1/storage/assets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete S3 asset');
  }
  return data;
}

export async function getPresignedDownloadUrl(keyOrUrl, token, filename = '') {
  const params = new URLSearchParams({ key: keyOrUrl });
  if (filename) params.set('filename', filename);
  const res = await fetch(`/api/v1/storage/presign-download?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.downloadUrl) {
    throw new Error(data.error || 'Unable to generate secure download link');
  }
  return data.downloadUrl;
}

function putFileWithProgress(uploadUrl, file, requiredHeaders = {}, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);

    Object.entries(requiredHeaders).forEach(([k, v]) => {
      xhr.setRequestHeader(k, v);
    });

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`S3 upload failed with HTTP ${xhr.status}. Check bucket CORS settings.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error uploading directly to AWS S3. Verify S3 CORS allows PUT from this origin.'));
    };

    xhr.send(file);
  });
}

export async function uploadFileToS3({
  file,
  scope = 'product-media',
  token,
  entityId = '',
  entityType = '',
  onProgress
}) {
  if (!file) throw new Error('No file selected for upload.');
  if (!token) throw new Error('Authentication required to upload files to S3.');

  const contentType = file.type || (file.name?.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

  // 1. Request presigned PUT URL from Express backend
  const presignRes = await fetch('/api/v1/storage/presign-upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      scope,
      filename: file.name,
      contentType,
      sizeBytes: file.size,
      entityId
    })
  });

  const presignData = await presignRes.json().catch(() => ({}));
  if (!presignRes.ok || !presignData.uploadUrl) {
    throw new Error(presignData.error || 'Could not initialize S3 upload');
  }

  // 2. Upload binary directly from browser to AWS S3
  await putFileWithProgress(
    presignData.uploadUrl,
    file,
    presignData.requiredHeaders || { 'Content-Type': contentType },
    onProgress
  );

  // 3. Register uploaded object in PostgreSQL media_assets registry
  const confirmRes = await fetch('/api/v1/storage/confirm-upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      key: presignData.key,
      scope,
      mimeType: contentType,
      sizeBytes: file.size,
      originalFilename: file.name,
      entityType: entityType || scope,
      entityId: entityId || null
    })
  });

  const confirmData = await confirmRes.json().catch(() => ({}));
  if (!confirmRes.ok) {
    throw new Error(confirmData.error || 'Uploaded to S3, but failed to register metadata.');
  }

  return {
    key: presignData.key,
    publicUrl: presignData.publicUrl || confirmData.asset?.publicUrl || null,
    isPrivate: Boolean(presignData.isPrivate),
    asset: confirmData.asset || null
  };
}
