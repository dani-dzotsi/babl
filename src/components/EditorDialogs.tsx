import { useEffect, useState } from 'react';
import { isSafeImageSource, isSafeUrl } from '../editor/extensions';
import { Modal } from './Modal';

interface LinkDialogProps {
  open: boolean;
  initialUrl: string;
  onClose: () => void;
  onApply: (url: string) => void;
  onRemove: () => void;
}

export function LinkDialog({ open, initialUrl, onClose, onApply, onRemove }: LinkDialogProps) {
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setUrl(initialUrl);
      setError('');
    }
  }, [open, initialUrl]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      onRemove();
      onClose();
      return;
    }
    if (!isSafeUrl(trimmed)) {
      setError('Enter a valid http://, https://, or mailto: URL.');
      return;
    }
    onApply(trimmed);
    onClose();
  };

  return (
    <Modal open={open} title="Insert link" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="link-url-input">URL</label>
          <input
            id="link-url-input"
            className="form-input"
            type="text"
            placeholder="https://example.com"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setError('');
            }}
          />
          {error && <p className="form-error">{error}</p>}
        </div>
        <div className="modal-footer">
          {initialUrl && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                onRemove();
                onClose();
              }}
            >
              Remove
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface ImageDialogProps {
  open: boolean;
  onClose: () => void;
  onInsert: (src: string, alt: string) => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function ImageDialog({ open, onClose, onInsert }: ImageDialogProps) {
  const [src, setSrc] = useState('');
  const [alt, setAlt] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSrc('');
      setAlt('');
      setError('');
    }
  }, [open]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSrc(reader.result);
        setError('');
      }
    };
    reader.onerror = () => setError('Could not read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isSafeImageSource(src)) {
      setError('Provide a valid image URL (http/https) or upload a PNG/JPEG/GIF/WebP file.');
      return;
    }
    onInsert(src.trim(), alt.trim());
    onClose();
  };

  return (
    <Modal open={open} title="Insert image" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="image-url-input">Image URL</label>
          <input
            id="image-url-input"
            className="form-input"
            type="text"
            placeholder="https://example.com/photo.png"
            value={src}
            onChange={(event) => {
              setSrc(event.target.value);
              setError('');
            }}
          />
        </div>
        <div className="form-field">
          <label htmlFor="image-upload-input">Or upload from computer (max 5 MB)</label>
          <input
            id="image-upload-input"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            onChange={handleFileChange}
          />
        </div>
        <div className="form-field">
          <label htmlFor="image-alt-input">Alt text (for accessibility)</label>
          <input
            id="image-alt-input"
            className="form-input"
            type="text"
            placeholder="Brief description of the image"
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
          />
          {error && <p className="form-error">{error}</p>}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Insert
          </button>
        </div>
      </form>
    </Modal>
  );
}
