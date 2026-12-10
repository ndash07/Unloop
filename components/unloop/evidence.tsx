"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Download,
  Eye,
  FileText,
  FolderLock,
  Paperclip,
  Trash2,
  Upload,
} from "lucide-react";
import {
  deleteEvidenceFile,
  getEvidenceFileUrl,
  listEvidenceFiles,
  uploadEvidenceFile,
} from "@/lib/workspace";
import { evidenceFileFields } from "@/lib/supabase/validation";
import type { EvidenceFile } from "@/lib/workspace-types";
import { dateLabel, errorText, Modal } from "./common";

const fileTypes =
  "application/pdf,image/png,image/jpeg,image/webp,text/plain,video/mp4,video/webm,audio/mpeg";
function sizeLabel(bytes: number) {
  return bytes < 1024
    ? bytes + " B"
    : bytes < 1024 * 1024
      ? (bytes / 1024).toFixed(1) + " KiB"
      : (bytes / 1024 / 1024).toFixed(1) + " MiB";
}
type Source =
  | { kind: "local"; file: File }
  | { kind: "stored"; file: EvidenceFile };

function Preview({ source, close }: { source: Source; close: () => void }) {
  const [url, setUrl] = useState("");
  const [download, setDownload] = useState("");
  const [plainText, setPlainText] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const name = source.file.name;
  const mime =
    source.kind === "local" ? source.file.type : source.file.mime_type;
  useEffect(() => {
    let current = true;
    const controller = new AbortController();
    let local = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        let file: Blob;
        if (source.kind === "local") {
          file = source.file;
        } else {
          const [previewUrl, downloadUrl] = await Promise.all([
            getEvidenceFileUrl(source.file),
            getEvidenceFileUrl(source.file, true),
          ]);
          if (!current) return;
          setDownload(downloadUrl);
          timer = setTimeout(() => {
            setDownload("");
            setError(
              "The download link has expired. Refresh it to download this file.",
            );
          }, 60000);
          const response = await fetch(previewUrl, {
            signal: controller.signal,
          });
          if (!response.ok)
            throw new Error(
              "The file could not be opened. Refresh the links to try again.",
            );
          file = await response.blob();
        }
        if (!current) return;
        if (mime === "text/plain") {
          const excerpt = await file.slice(0, 65536).text();
          if (current)
            setPlainText(
              file.size > 65536
                ? excerpt + "\n… (first 64 KiB shown)"
                : excerpt,
            );
          return;
        }
        if (mime === "application/pdf") {
          const header = await file.slice(0, 1024).text();
          if (!header.includes("%PDF-"))
            throw new Error(
              "This file does not contain a recognised PDF header.",
            );
        }
        if (!current) return;
        local = URL.createObjectURL(file.slice(0, file.size, mime));
        setUrl(local);
      } catch (e) {
        if (current) setError(errorText(e));
      }
    }
    void load();
    return () => {
      current = false;
      controller.abort();
      if (local) URL.revokeObjectURL(local);
      clearTimeout(timer);
    };
  }, [source, retry, mime]);
  const refresh = () => {
    setError("");
    setDownload("");
    setUrl("");
    setPlainText(null);
    setRetry((n) => n + 1);
  };
  return (
    <Modal title="File preview" onClose={close}>
      <div className="wrap-line">
        <strong className="file-name">{name}</strong>
        <span className="tag">
          {source.kind === "local" ? "Local preview · unsaved" : "Private file"}
        </span>
      </div>
      {!url && plainText === null && !error && (
        <p className="helper" role="status">
          Preparing preview…
        </p>
      )}
      {plainText !== null && <pre className="text-preview">{plainText}</pre>}
      {url &&
        (mime.startsWith("image/") ? (
          <div className="image-preview">
            <Image
              fill
              unoptimized
              sizes="(max-width: 580px) 90vw, 530px"
              src={url}
              alt={name}
            />
          </div>
        ) : mime.startsWith("video/") ? (
          <video
            className="file-preview"
            controls
            preload="metadata"
            aria-label={name}
            src={url}
          />
        ) : mime.startsWith("audio/") ? (
          <audio
            className="file-preview"
            controls
            preload="metadata"
            aria-label={name}
            src={url}
          />
        ) : (
          <iframe
            className="file-preview file-preview-frame"
            src={url}
            title={name}
          />
        ))}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        {url && mime === "application/pdf" && (
          <a
            className="btn secondary"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open PDF in new tab
          </a>
        )}
        {error && source.kind === "stored" && (
          <button type="button" className="btn secondary" onClick={refresh}>
            Refresh links
          </button>
        )}
        {download && (
          <a
            className="btn secondary"
            href={download}
            download={name}
            target="_blank"
            rel="noreferrer"
          >
            <Download size={16} />
            Download file
          </a>
        )}
        <button className="btn primary" onClick={close}>
          Close preview
        </button>
      </div>
    </Modal>
  );
}

export default function Evidence({
  userId,
  configured,
  onAccount,
}: {
  userId: string | null;
  configured: boolean;
  onAccount: () => void;
}) {
  const [selected, setSelected] = useState<File | null>(null);
  const [items, setItems] = useState<EvidenceFile[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [confirm, setConfirm] = useState<EvidenceFile | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [listError, setListError] = useState("");
  const [loading, setLoading] = useState(!!userId);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const mount = useRef(true);
  useEffect(() => {
    mount.current = true;
    return () => {
      mount.current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    if (userId)
      listEvidenceFiles(userId)
        .then((files) => {
          if (current) setItems(files);
        })
        .catch((e) => {
          if (current) setListError(errorText(e));
        })
        .finally(() => {
          if (current) setLoading(false);
        });
    return () => {
      current = false;
    };
  }, [userId, retry]);
  function select(file: File | undefined) {
    setError("");
    setNotice("");
    setSelected(null);
    if (!file) return;
    try {
      evidenceFileFields(file);
      setSelected(file);
    } catch (e) {
      setError(errorText(e));
    }
  }
  async function upload() {
    if (!selected || !userId || busy) return;
    setBusy("upload");
    setError("");
    setNotice("");
    try {
      const row = await uploadEvidenceFile(userId, selected);
      if (mount.current) {
        setItems((files) => [row, ...files]);
        setSelected(null);
        setNotice("File uploaded to your private workspace.");
      }
    } catch (e) {
      if (mount.current) setError(errorText(e));
    } finally {
      if (mount.current) setBusy("");
    }
  }
  async function erase() {
    if (!confirm || !userId || busy) return;
    setBusy("delete");
    setError("");
    setNotice("");
    try {
      await deleteEvidenceFile(userId, confirm);
      if (mount.current) {
        setItems((files) => files.filter((row) => row.id !== confirm.id));
        setConfirm(null);
        setNotice("File deleted.");
      }
    } catch (e) {
      if (mount.current) setError(errorText(e));
    } finally {
      if (mount.current) setBusy("");
    }
  }
  return (
    <div className="stack">
      <section className="panel padded">
        <div className="inline-heading">
          <span className="section-icon blue">
            <Upload size={18} />
          </span>
          <h2>{userId ? "Upload evidence" : "Preview a local file"}</h2>
        </div>
        <div className="file-zone">
          <Paperclip size={23} aria-hidden="true" />
          <div>
            <strong className="file-name">
              {selected?.name ?? "Choose evidence from your device"}
            </strong>
            <p>
              {selected
                ? sizeLabel(selected.size) + " · Selected locally"
                : "PDF, text, PNG, JPEG, WebP, MP3, MP4, or WebM. Up to 20 MiB."}
            </p>
          </div>
          <input
            type="file"
            hidden
            ref={input}
            accept={fileTypes}
            onChange={(e) => {
              select(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="btn secondary"
            disabled={!!busy}
            onClick={() => input.current?.click()}
          >
            {selected ? "Choose another file" : "Choose file"}
          </button>
        </div>
        {!userId && (
          <p className="helper">
            Local previews stay on this device.{" "}
            {configured
              ? "Sign in to upload and save evidence."
              : "Connect your Supabase project and sign in to upload evidence."}
          </p>
        )}
        {selected && (
          <div className="actions upload-actions">
            <button
              className="btn secondary"
              disabled={!!busy}
              onClick={() => setSource({ kind: "local", file: selected })}
            >
              <Eye size={16} />
              Preview file
            </button>
            {userId && (
              <button
                className="btn primary"
                disabled={!!busy || loading || !!listError}
                onClick={upload}
              >
                <Upload size={16} />
                {busy === "upload" ? "Uploading…" : "Upload file"}
              </button>
            )}
          </div>
        )}
        {error && !confirm && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
      </section>
      <section className="panel padded">
        <div className="inline-heading">
          <span className="section-icon">
            <FolderLock size={18} />
          </span>
          <h2>Saved files</h2>
        </div>
        {!userId ? (
          <>
            <p className="panel-copy">
              Sign in to access your private evidence files.
            </p>
            <button className="btn secondary" onClick={onAccount}>
              Open account
            </button>
          </>
        ) : listError ? (
          <div className="error" role="alert">
            {listError}{" "}
            <button
              className="text-btn"
              onClick={() => {
                setListError("");
                setLoading(true);
                setRetry((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <p className="panel-copy" role="status">
            Loading files…
          </p>
        ) : !items.length ? (
          <p className="panel-copy">
            No saved files yet. Upload a receipt or confirmation to add your
            first file.
          </p>
        ) : (
          items.map((row) => (
            <div className="saved-row" key={row.id}>
              <FileText size={20} />
              <div className="file-identity">
                <strong>{row.name}</strong>
                <small>
                  {sizeLabel(row.size_bytes)} · {dateLabel(row.created_at)}
                </small>
              </div>
              <button
                className="btn secondary"
                disabled={!!busy}
                onClick={() => setSource({ kind: "stored", file: row })}
              >
                <Eye size={15} />
                Preview
              </button>
              <button
                className="icon-btn"
                disabled={!!busy}
                aria-label={"Delete " + row.name}
                onClick={() => {
                  setError("");
                  setConfirm(row);
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </section>
      {source && <Preview source={source} close={() => setSource(null)} />}
      {confirm && (
        <Modal
          title="Delete this file?"
          onClose={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <p className="file-name">
            Permanently remove <strong>{confirm.name}</strong> from your private
            workspace.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="btn secondary"
              disabled={!!busy}
              onClick={() => setConfirm(null)}
            >
              Keep file
            </button>
            <button className="btn danger" disabled={!!busy} onClick={erase}>
              {busy ? "Deleting…" : "Delete file"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
