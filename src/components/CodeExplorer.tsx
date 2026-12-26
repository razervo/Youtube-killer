import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Folder, Search } from 'lucide-react';
import { androidProjectFiles, downloadAndroidProjectZip, ProjectFile } from '../data/androidProject';

function tokenizeLine(line: string, lang: ProjectFile['language']): React.ReactNode {
  if (lang === 'kotlin') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return <span className="text-stone-400 dark:text-stone-500">{line}</span>;
    }
    const parts = line.split(/(".*?"|\b(?:package|import|fun|val|var|class|object|interface|sealed|data|enum|override|private|suspend|return|when|if|else|try|catch|finally|for|in|is|true|false|null|by|const)\b)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-emerald-700 dark:text-emerald-300/90">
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
          <span key={idx} className="text-[#8B682B] font-medium dark:text-[#D4AF6A]">
            {part}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  }

  if (lang === 'xml' || lang === 'html') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('<!--')) {
      return <span className="text-stone-400 dark:text-stone-500">{line}</span>;
    }
    const parts = line.split(/(".*?"|<\/?[\w:-]+|\/?>)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-emerald-700 dark:text-emerald-300/90">
            {part}
          </span>
        );
      }
      if (/^<\/?[\w:-]+$|^\/?>$/.test(part)) {
        return (
          <span key={idx} className="text-[#8B682B] font-medium dark:text-[#D4AF6A]">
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
    androidProjectFiles.find((f) => f.name === 'SpotifyMetadataResolver.kt') ||
    androidProjectFiles.find((f) => f.name === 'MainActivity.kt') ||
    androidProjectFiles[0];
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
    <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#E4DDD0] dark:border-[#27272E] bg-white dark:bg-[#111114] overflow-hidden min-h-[640px]">
      <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-[#E4DDD0] dark:border-[#27272E] flex flex-col">
        <div className="p-3.5 border-b border-[#E4DDD0] dark:border-[#27272E] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#141311] dark:text-[#F4F3EF]">
              Tubebify Project
            </span>
            <span className="text-[11px] tabular-nums text-[#69645A] dark:text-[#9C9A93]">
              {androidProjectFiles.length} files
            </span>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#8F897E] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter files…"
              className="w-full rounded-lg border border-[#E4DDD0] dark:border-[#2E2E36] bg-[#FAF8F4] dark:bg-[#09090B] pl-8 pr-3 py-1.5 text-xs text-[#141311] dark:text-[#F4F3EF] placeholder:text-[#8F897E] outline-none focus:border-[#9A7432] dark:focus:border-[#D4AF6A]"
            />
          </div>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-2 max-h-[280px] lg:max-h-[580px] space-y-3">
          {groupedFolders.length === 0 ? (
            <p className="px-2 py-4 text-xs text-[#69645A] dark:text-[#9C9A93]">
              No files match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            groupedFolders.map(([folder, files]) => (
              <div key={folder} className="space-y-0.5">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-[#69645A] dark:text-[#9C9A93]">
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
                          ? 'bg-[#F3E8D0] text-[#3B2A0C] font-medium dark:bg-[#2A2315] dark:text-[#F3E2BE]'
                          : 'text-[#3A362E] hover:bg-[#F1EDE5] dark:text-[#D8D6CF] dark:hover:bg-[#1A1A1F]'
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

      <section className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
        {activeFile ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E4DDD0] dark:border-[#27272E]">
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium text-[#141311] dark:text-[#F4F3EF] truncate">
                  {activeFile.path}
                </p>
                <p className="text-[11px] tabular-nums text-[#69645A] dark:text-[#9C9A93]">
                  {lines.length} lines · {activeFile.content.length.toLocaleString()} bytes
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD0] dark:border-[#2E2E36] px-3 py-1.5 text-xs font-medium text-[#3A362E] dark:text-[#D8D6CF] hover:bg-[#F1EDE5] dark:hover:bg-[#1A1A1F] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#D4AF6A]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD0] dark:border-[#2E2E36] px-3 py-1.5 text-xs font-medium text-[#3A362E] dark:text-[#D8D6CF] hover:bg-[#F1EDE5] dark:hover:bg-[#1A1A1F] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  File
                </button>
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={downloading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#9A7432] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#826026] dark:bg-[#D4AF6A] dark:text-[#141008] dark:hover:bg-[#E8CC92] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloading ? 'Packaging…' : 'All (.zip)'}
                </button>
              </div>
            </div>

            <div className="studio-scroll flex-1 overflow-auto bg-[#FAF8F4] dark:bg-[#09090B] p-4 max-h-[600px]">
              <table className="w-full border-collapse font-mono text-[12px] leading-[1.6]">
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={idx}>
                      <td className="select-none pr-4 text-right align-top tabular-nums text-[#8F897E] dark:text-[#55534D] w-10">
                        {idx + 1}
                      </td>
                      <td className="whitespace-pre text-[#1F1D18] dark:text-[#ECEAE4]">
                        {tokenizeLine(line, activeFile.language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-12 text-sm text-[#69645A] dark:text-[#9C9A93]">
            Select a file to inspect its source code.
          </div>
        )}
      </section>
    </div>
  );
}
