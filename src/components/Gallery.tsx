import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Download, Printer } from 'lucide-react';
import { findGalleryProject, galleryProjects, type GalleryProject } from '@/lib/gallery';

export function Gallery({ onOpen }: { onOpen: (slug: string) => void }) {
  return (
    <section className="gallery-page">
      <div className="gallery-head">
        <p className="eyebrow">Previous work / {galleryProjects.length} projects</p>
        <h1>
          THE WORK.
          <br />
          <span>ON THE FIELD.</span>
        </h1>
        <p>Real Kenean Sportswear kits and tracksuits, made for real teams.</p>
      </div>

      <div className="gallery-grid">
        {galleryProjects.map((project, index) => (
          <article className="gallery-card" key={project.slug}>
            <button type="button" className="gallery-card-image" onClick={() => onOpen(project.slug)} aria-label={`Open ${project.title}`}>
              <img src={project.images[0].src} alt={project.images[0].alt} />
              <span className="gallery-card-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="gallery-card-category">{project.category}</span>
            </button>
            <div className="gallery-card-body">
              <p className="eyebrow">{project.collection}</p>
              <h2>
                <button type="button" onClick={() => onOpen(project.slug)}>
                  {project.title}
                </button>
              </h2>
              <p>{project.summary}</p>
              <div className="gallery-card-foot">
                <div className="swatches">
                  {project.colors.map((color) => (
                    <span key={color.hex} style={{ background: color.hex }} title={color.name} />
                  ))}
                </div>
                <button type="button" className="text-button" onClick={() => onOpen(project.slug)}>
                  View project <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function downloadBlob(content: BlobPart, type: string, filename: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function QrPanel({ project }: { project: GalleryProject }) {
  const configuredBase = String(import.meta.env.VITE_PREVIEW_QR_BASE_URL ?? '').replace(/\/+$/, '');
  const isProductionHost = /(^|\.)kenansportswear\.vercel\.app$/i.test(window.location.hostname);
  const base = configuredBase || window.location.origin;
  const blocked = !configuredBase && isProductionHost;
  const targetUrl = `${base}/gallery/${project.slug}`;
  const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname) && !configuredBase;

  const [qrSvg, setQrSvg] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (blocked) return;
    let cancelled = false;
    QRCode.toString(targetUrl, {
      type: 'svg',
      margin: 2,
      width: 280,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b0c0e', light: '#ffffff' },
    })
      .then((svg) => {
        if (!cancelled) {
          setQrSvg(svg);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) setError('The QR code could not be generated. Check the page address and try again.');
      });
    return () => {
      cancelled = true;
    };
  }, [targetUrl, blocked]);

  const downloadSvg = () => {
    if (!qrSvg) return;
    downloadBlob(qrSvg, 'image/svg+xml', `kenean-${project.slug}-qr.svg`);
  };

  const downloadPng = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(targetUrl, {
        width: 1024,
        margin: 3,
        errorCorrectionLevel: 'M',
        color: { dark: '#0b0c0e', light: '#ffffff' },
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `kenean-${project.slug}-qr.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError('The PNG file could not be created. Try the SVG download.');
    }
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy failed. Select the address and copy it by hand.');
    }
  };

  return (
    <aside className="qr-panel">
      <div className="qr-panel-head">
        <p className="eyebrow">Project QR code</p>
        <h3>Scan to open this project</h3>
      </div>

      {blocked ? (
        <p className="field-error" role="alert">
          This is the production address. Preview QR codes are off here. Set VITE_PREVIEW_QR_BASE_URL to the preview
          deployment address to make preview QR codes.
        </p>
      ) : (
        <>
          <div className="qr-print">
            <div className="qr-box">
              {error ? (
                <span className="qr-error">{error}</span>
              ) : qrSvg ? (
                <div className="qr-svg" dangerouslySetInnerHTML={{ __html: qrSvg }} aria-label={`QR code for ${project.title}`} />
              ) : (
                <span className="qr-loading">Creating QR code...</span>
              )}
            </div>
            <p className="qr-print-title">{project.title}</p>
            <p className="qr-print-url">{targetUrl}</p>
          </div>

          <label className="qr-url">
            <span>Destination</span>
            <input readOnly value={targetUrl} onFocus={(event) => event.target.select()} />
          </label>

          <div className="qr-actions">
            <button type="button" className="button button-dark" onClick={downloadSvg} disabled={!qrSvg}>
              <Download size={15} /> Download SVG
            </button>
            <button type="button" className="button button-outline" onClick={() => void downloadPng()}>
              <Download size={15} /> PNG (1024px)
            </button>
            <button type="button" className="button button-outline" onClick={() => void copyUrl()}>
              {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy URL'}
            </button>
            <button type="button" className="button button-outline" onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
          </div>

          {isLocal && (
            <p className="panel-note">
              The code points to this local test address. Set VITE_PREVIEW_QR_BASE_URL to the preview deployment address
              before you print codes for others.
            </p>
          )}
        </>
      )}
    </aside>
  );
}

export function GalleryDetail({ slug, onBack, onOpen }: { slug: string; onBack: () => void; onOpen: (slug: string) => void }) {
  const project = useMemo(() => findGalleryProject(slug), [slug]);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setActiveImage(0);
  }, [slug]);

  if (!project) {
    return (
      <section className="gallery-page gallery-missing">
        <p className="eyebrow">Gallery</p>
        <h1>Project not found.</h1>
        <p>This project address does not match a published Kenean project.</p>
        <button type="button" className="button button-dark" onClick={onBack}>
          <ArrowLeft size={15} /> All projects
        </button>
      </section>
    );
  }

  const image = project.images[Math.min(activeImage, project.images.length - 1)];
  const otherProjects = galleryProjects.filter((item) => item.slug !== project.slug);

  return (
    <section className="gallery-page gallery-detail">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Previous work
      </button>

      <div className="gallery-detail-head">
        <div>
          <p className="eyebrow">
            {project.collection} / {project.year}
          </p>
          <h1>{project.title}</h1>
        </div>
        <p className="gallery-detail-summary">{project.summary}</p>
      </div>

      <div className="gallery-detail-layout">
        <div className="gallery-viewer">
          <div className="gallery-viewer-main">
            <img src={image.src} alt={image.alt} />
            <span className="gallery-viewer-label">{image.label}</span>
          </div>
          {project.images.length > 1 && (
            <div className="gallery-thumbs" role="group" aria-label="Project images">
              {project.images.map((item, index) => (
                <button
                  key={item.src + item.label}
                  type="button"
                  className={index === activeImage ? 'active' : ''}
                  aria-pressed={index === activeImage}
                  onClick={() => setActiveImage(index)}
                >
                  <img src={item.src} alt="" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="gallery-detail-info">
          <dl className="gallery-meta">
            <div>
              <dt>Category</dt>
              <dd>{project.category}</dd>
            </div>
            <div>
              <dt>Collection</dt>
              <dd>{project.collection}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>{project.year}</dd>
            </div>
          </dl>

          <div className="gallery-colors">
            <span className="detail-label">Main colors</span>
            <ul>
              {project.colors.map((color) => (
                <li key={color.hex}>
                  <i style={{ background: color.hex }} aria-hidden="true" />
                  {color.name}
                </li>
              ))}
            </ul>
          </div>

          <p className="gallery-description">{project.description}</p>

          <div className="gallery-detail-cta">
            <button
              type="button"
              className="text-button"
              onClick={() => onOpen(otherProjects[0]?.slug ?? project.slug)}
            >
              Next project: {otherProjects[0]?.title} <ArrowUpRight size={15} />
            </button>
          </div>

          <QrPanel project={project} />
        </div>
      </div>
    </section>
  );
}
