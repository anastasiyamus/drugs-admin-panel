import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  getApiErrorMessage,
  prepareImportFromFile,
  prepareImportFromUrl,
} from "./tempDrugImportApi";

type ImportRequest =
  | {
      source: "url";
      apiUrl: string;
    }
  | {
      source: "file";
      file: File;
    };

export function TempDrugImportStartPage() {
  const navigate = useNavigate();
  const [apiUrl, setApiUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [activeSource, setActiveSource] = useState<ImportRequest["source"] | null>(null);

  const importMutation = useMutation({
    mutationFn: (request: ImportRequest) => {
      if (request.source === "url") {
        return prepareImportFromUrl(request.apiUrl);
      }

      return prepareImportFromFile(request.file);
    },
    onSuccess: (mappingData) => {
      navigate("/temp-drug-import/mapping", { state: { mappingData } });
    },
  });

  const isSubmitting = importMutation.isPending;
  const isUrlValid = useMemo(() => isValidHttpUrl(apiUrl), [apiUrl]);
  const isFileValid = selectedFile ? isExcelFile(selectedFile) : false;

  function handleUrlSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedUrl = apiUrl.trim();

    if (!isValidHttpUrl(trimmedUrl)) {
      setUrlError("Enter a valid http or https URL");
      return;
    }

    setUrlError("");
    setActiveSource("url");
    importMutation.mutate({ source: "url", apiUrl: trimmedUrl });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setSelectedFile(null);
      setFileError("");
      return;
    }

    if (!isExcelFile(file)) {
      setSelectedFile(null);
      setFileError("Only Excel files are supported for now");
      return;
    }

    setSelectedFile(file);
    setFileError("");
  }

  function handleFileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFile || !isFileValid) {
      setFileError("Choose an Excel file before continuing");
      return;
    }

    setFileError("");
    setActiveSource("file");
    importMutation.mutate({ source: "file", file: selectedFile });
  }

  return (
    <section className="ds-page" aria-labelledby="import-drug-data-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="import-drug-data-title">Import Drug Data</h1>
          </div>
        </header>
      </div>

      <div className="admin-import-options">
        <form className="ds-card admin-card-stack" onSubmit={handleUrlSubmit}>
          <div className="ds-card__content">
            <h2 className="ds-card__title">Import via URL</h2>
            <p className="ds-card__meta">Use an API export URL as the import source.</p>
          </div>

          <label className="ds-field">
            <span className="ds-label">API URL</span>
            <input
              className={urlError ? "ds-input ds-input--error" : "ds-input"}
              value={apiUrl}
              onChange={(event) => {
                setApiUrl(event.target.value);
                setUrlError("");
              }}
              placeholder="https://your-server.com/drugs/export"
              disabled={isSubmitting}
            />
          </label>
          {urlError ? <p className="ds-field__hint is-error">{urlError}</p> : null}

          <div className="ds-inline-actions">
            <button
              className="ds-button ds-button--default"
              type="submit"
              disabled={!isUrlValid || isSubmitting}
            >
              <span className="ds-button__label">
                {isSubmitting && activeSource === "url" ? "Preparing..." : "Continue"}
              </span>
            </button>
          </div>
        </form>

        <form className="ds-card admin-card-stack" onSubmit={handleFileSubmit}>
          <div className="ds-card__content">
            <h2 className="ds-card__title">Import from File</h2>
            <p className="ds-card__meta">Choose an Excel file to prepare the mapping step.</p>
          </div>

          <label className="ds-field">
            <span className="ds-label">Excel File</span>
            <input
              className="ds-input"
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              disabled={isSubmitting}
            />
          </label>
          {selectedFile ? <p className="ds-field__hint">Selected file: {selectedFile.name}</p> : null}
          {fileError ? <p className="ds-field__hint is-error">{fileError}</p> : null}

          {selectedFile ? (
            <div className="ds-inline-actions">
              <button
                className="ds-button ds-button--default"
                type="submit"
                disabled={!isFileValid || isSubmitting}
              >
                <span className="ds-button__label">
                  {isSubmitting && activeSource === "file" ? "Preparing..." : "Continue"}
                </span>
              </button>
            </div>
          ) : null}
        </form>
      </div>

      {importMutation.isError ? (
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Import preparation failed</h2>
            <p>{getApiErrorMessage(importMutation.error)}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isExcelFile(file: File) {
  const fileName = file.name.toLowerCase();
  return fileName.endsWith(".xlsx") || fileName.endsWith(".xls");
}
