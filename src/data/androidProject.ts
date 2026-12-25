import JSZip from 'jszip';
import filesMap from 'virtual:android-project-files';

export interface ProjectFile {
  path: string;
  name: string;
  content: string;
  language: 'kotlin' | 'xml' | 'toml' | 'properties' | 'markdown' | 'proguard' | 'text';
  folder: string;
}

function detectLanguage(path: string): ProjectFile['language'] {
  if (path.endsWith('.kt') || path.endsWith('.kts')) return 'kotlin';
  if (path.endsWith('.xml')) return 'xml';
  if (path.endsWith('.toml')) return 'toml';
  if (path.endsWith('.properties')) return 'properties';
  if (path.endsWith('.md')) return 'markdown';
  if (path.endsWith('.pro')) return 'proguard';
  return 'text';
}

export const androidProjectFiles: ProjectFile[] = Object.entries(filesMap)
  .map(([cleanPath, content]) => {
    const parts = cleanPath.split('/');
    const name = parts[parts.length - 1];
    const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : '';
    return {
      path: cleanPath,
      name,
      content: typeof content === 'string' ? content : String(content),
      language: detectLanguage(cleanPath),
      folder,
    };
  })
  .sort((a, b) => a.path.localeCompare(b.path));

export async function downloadAndroidProjectZip(): Promise<number> {
  const zip = new JSZip();
  const root = zip.folder('MediaConverter');
  if (!root) return 0;

  for (const file of androidProjectFiles) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'MediaConverter-Android-Kotlin-Compose.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return androidProjectFiles.length;
}
