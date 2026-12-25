import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Folder, Search } from 'lucide-react';
import { androidProjectFiles, downloadAndroidProjectZip, ProjectFile } from '../data/androidProject';

function tokenizeLine(line: string, lang: ProjectFile['language']): React.ReactNode {
  if (lang === 'kotlin') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return <span className="text-slate-400 dark:text-slate-500">{line}</span>;
    }
    const parts = line.split(/(".*?"|\b(?:package|import|fun|val|var|class|object|interface|sealed|data|enum|override|private|suspend|return|when|if|else|try|catch|finally|for|in|is|true|false|null|by|const)\b)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-emerald-700 dark:text-emerald-400">
            {part}
          </span>
        );
      }
      if (
        /^(package|import|fun|val|var|class|object|interface|sealed|data|enum|override|private|suspend|return|when|if|else|try|catch|finally|for|in|is|true|false|null|by|const)$/.test(
          part
        )
      ) {
        return (
          <span key={idx} className="text-teal-700 font-medium dark:text-teal-300">
            {part}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  }

  if (lang === 'xml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('<!--')) {
      return <span className="text-slate-400 dark:text-slate-500">{line}</span>;
    }
    const parts = line.split(/(".*?"|<\/?[\w:-]+|\/?>)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-emerald-700 dark:text-emerald-400">
            {part}
          </span>
        );
      }
      if (/^<\/?[\w:-]+$|^\/?>$/.test(part)) {
        return (
          <span key={idx} className="text-teal-700 font-medium dark:text-teal-300">
            {part}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  }

  return line;
}

export function CodeExplorer() {
  const defaultFile =
    androidProjectFiles.find((f) => f.name === 'MainActivity.kt') || androidProjectFiles[0];
  const [selectedPath, setSelectedPath] = useState(defaultFile?.path || '');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return androidProjectFiles;
    return androidProjectFiles.filter(
      (f) => f.path.toLowerCase().includes(q) || f.name.toLowerCase().includes(q)
    );
  }, [query]);

  const groupedFolders = useMemo(() => {
    const map = new Map<string, ProjectFile[]>();
    for (const file of filteredFiles) {
      const key = file.folder || 'root';
      const list = map.get(key) || [];
      list.push(file);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredFiles]);

  const activeFile =
    androidProjectFiles.find((f) => f.path === selectedPath) || filteredFiles[0] || null;

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  const lines = activeFile ? activeFile.content.split('\n') : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[640px]">
      {/* File Tree Sidebar */}
      <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Android Project
            </span>
            <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {androidProjectFiles.length} files
            </span>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter files…"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-teal-600 dark:focus:border-teal-400"
            />
          </div>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-2 max-h-[280px] lg:max-h-[580px] space-y-3">
          {groupedFolders.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400">
              No files match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            groupedFolders.map(([folder, files]) => (
              <div key={folder} className="space-y-0.5">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <Folder className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-mono">{folder === 'root' ? '/' : folder}</span>
                </div>
                {files.map((file) => {
                  const selected = activeFile?.path === file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-teal-50 text-teal-800 font-medium dark:bg-teal-950/60 dark:text-teal-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      <span className="truncate font-mono">{file.name}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Code Viewer */}
      <section className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
        {activeFile ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {activeFile.path}
                </p>
                <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {lines.length} lines · {activeFile.content.length.toLocaleString()} bytes
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  File
                </button>
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={downloading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloading ? 'Packaging…' : 'All (.zip)'}
                </button>
              </div>
            </div>

            <div className="studio-scroll flex-1 overflow-auto bg-slate-50/70 dark:bg-slate-950 p-4 max-h-[600px]">
              <table className="w-full border-collapse font-mono text-[12px] leading-[1.6]">
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={idx}>
                      <td className="select-none pr-4 text-right align-top tabular-nums text-slate-400 dark:text-slate-600 w-10">
                        {idx + 1}
                      </td>
                      <td className="whitespace-pre text-slate-800 dark:text-slate-200">
                        {tokenizeLine(line, activeFile.language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-500 dark:text-slate-400">
            Select a file to inspect its source code.
          </div>
        )}
      </section>
    </div>
  );
}
