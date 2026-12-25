package com.mediaconverter.app.storage

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import com.mediaconverter.app.model.LibraryEntry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

object MediaStorage {

    const val ROOT_FOLDER_NAME = "MediaConverter"
    private val SUPPORTED_EXTENSIONS = setOf("mp4", "mp3", "m4a")

    fun sanitizeFolderName(raw: String): String {
        val cleaned = raw
            .replace(Regex("[\\\\/:*?\"<>|]"), "_")
            .replace(Regex("\\s+"), " ")
            .trim()
            .take(80)
        return cleaned.ifBlank { "Playlist" }
    }

    /**
     * Private app staging directory where yt-dlp and ffmpeg write directly
     * without hitting Android 11+ Scoped Storage restrictions mid-mux.
     */
    fun createStagingDir(context: Context, jobId: String): File {
        val base = context.getExternalFilesDir("MediaStaging") ?: File(context.filesDir, "MediaStaging")
        return File(base, jobId).apply { mkdirs() }
    }

    /**
     * Public Downloads/MediaConverter target folder for direct access on API <= 28
     * and readable display path on all API levels.
     */
    fun getPublicRootDir(): File {
        val downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        return File(downloads, ROOT_FOLDER_NAME).apply { mkdirs() }
    }

    fun getRelativeDisplayPath(playlistFolder: String?): String {
        return if (playlistFolder.isNullOrBlank()) {
            "Downloads/$ROOT_FOLDER_NAME/"
        } else {
            "Downloads/$ROOT_FOLDER_NAME/${sanitizeFolderName(playlistFolder)}/"
        }
    }

    /**
     * Exports finished .mp4/.mp3/.m4a files from staging into
     * Downloads/MediaConverter/[PlaylistTitle]/ using MediaStore.Downloads on API 29+
     * and direct file copy + MediaScannerConnection.scanFile on older releases.
     */
    suspend fun exportStagedFiles(
        context: Context,
        stagingDir: File,
        playlistTitle: String?
    ): List<String> = withContext(Dispatchers.IO) {
        val exportedNames = mutableListOf<String>()
        val safePlaylist = playlistTitle?.let { sanitizeFolderName(it) }
        val mediaFiles = stagingDir.walkTopDown()
            .filter { it.isFile && it.extension.lowercase() in SUPPORTED_EXTENSIONS }
            .toList()

        for (source in mediaFiles) {
            val mimeType = mimeTypeFor(source.extension)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val relativePath = if (safePlaylist != null) {
                    "${Environment.DIRECTORY_DOWNLOADS}/$ROOT_FOLDER_NAME/$safePlaylist"
                } else {
                    "${Environment.DIRECTORY_DOWNLOADS}/$ROOT_FOLDER_NAME"
                }

                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, source.name)
                    put(MediaStore.Downloads.MIME_TYPE, mimeType)
                    put(MediaStore.Downloads.RELATIVE_PATH, relativePath)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }

                val resolver = context.contentResolver
                val itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (itemUri != null) {
                    resolver.openOutputStream(itemUri)?.use { output ->
                        source.inputStream().use { input ->
                            input.copyTo(output)
                        }
                    }
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    resolver.update(itemUri, values, null, null)

                    // Trigger MediaScanner so Gallery / Music apps index immediately
                    val relativeSubDir = if (safePlaylist != null) {
                        "$ROOT_FOLDER_NAME/$safePlaylist"
                    } else {
                        ROOT_FOLDER_NAME
                    }
                    val scannedFile = File(
                        File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), relativeSubDir),
                        source.name
                    )
                    MediaScannerConnection.scanFile(
                        context,
                        arrayOf(scannedFile.absolutePath),
                        arrayOf(mimeType),
                        null
                    )
                    exportedNames += source.name
                }
            } else {
                val targetDir = if (safePlaylist != null) {
                    File(getPublicRootDir(), safePlaylist).apply { mkdirs() }
                } else {
                    getPublicRootDir()
                }
                val dest = uniqueFile(targetDir, source.name)
                source.copyTo(dest, overwrite = false)
                MediaScannerConnection.scanFile(
                    context,
                    arrayOf(dest.absolutePath),
                    arrayOf(mimeType),
                    null
                )
                exportedNames += dest.name
            }
        }

        stagingDir.deleteRecursively()
        exportedNames
    }

    /**
     * Scans Downloads/MediaConverter/ and groups playlist subfolders cleanly.
     */
    suspend fun scanLibrary(context: Context): List<LibraryEntry> = withContext(Dispatchers.IO) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            scanLibraryViaMediaStore(context)
        } else {
            scanLibraryDirect()
        }
    }

    private fun scanLibraryViaMediaStore(context: Context): List<LibraryEntry> {
        val topLevelFiles = mutableListOf<LibraryEntry.MediaFile>()
        val folders = mutableMapOf<String, MutableList<LibraryEntry.MediaFile>>()

        val collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI
        val projection = arrayOf(
            MediaStore.Downloads._ID,
            MediaStore.Downloads.DISPLAY_NAME,
            MediaStore.Downloads.SIZE,
            MediaStore.Downloads.DATE_MODIFIED,
            MediaStore.Downloads.MIME_TYPE,
            MediaStore.Downloads.RELATIVE_PATH
        )
        val selection = "${MediaStore.Downloads.RELATIVE_PATH} LIKE ?"
        val selectionArgs = arrayOf("${Environment.DIRECTORY_DOWNLOADS}/$ROOT_FOLDER_NAME%")
        val sortOrder = "${MediaStore.Downloads.DATE_MODIFIED} DESC"

        val prefix = "${Environment.DIRECTORY_DOWNLOADS}/$ROOT_FOLDER_NAME/"

        context.contentResolver.query(collection, projection, selection, selectionArgs, sortOrder)
            ?.use { cursor ->
                val idCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads._ID)
                val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.DISPLAY_NAME)
                val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.SIZE)
                val modCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.DATE_MODIFIED)
                val mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.MIME_TYPE)
                val relCol = cursor.getColumnIndexOrThrow(MediaStore.Downloads.RELATIVE_PATH)

                while (cursor.moveToNext()) {
                    val name = cursor.getString(nameCol) ?: continue
                    val ext = name.substringAfterLast('.', "").lowercase()
                    if (ext !in SUPPORTED_EXTENSIONS) continue

                    val id = cursor.getLong(idCol)
                    val size = cursor.getLong(sizeCol)
                    val modified = cursor.getLong(modCol) * 1000L
                    val mime = cursor.getString(mimeCol) ?: mimeTypeFor(ext)
                    val relative = cursor.getString(relCol) ?: prefix
                    val uri = ContentUris.withAppendedId(collection, id)

                    val mediaFile = LibraryEntry.MediaFile(
                        id = "ms_$id",
                        name = name,
                        lastModified = modified,
                        extension = ext,
                        sizeBytes = size,
                        mimeType = mime,
                        file = null,
                        contentUri = uri
                    )

                    val subPath = relative.removePrefix(prefix).trim('/')
                    if (subPath.isBlank()) {
                        topLevelFiles += mediaFile
                    } else {
                        val folderName = subPath.substringBefore('/')
                        folders.getOrPut(folderName) { mutableListOf() }.add(mediaFile)
                    }
                }
            }

        val folderEntries = folders.map { (name, items) ->
            LibraryEntry.PlaylistFolder(
                id = "folder_$name",
                name = name,
                lastModified = items.maxOfOrNull { it.lastModified } ?: 0L,
                folder = null,
                children = items.sortedBy { it.name.lowercase() }
            )
        }

        return (folderEntries + topLevelFiles).sortedByDescending { it.lastModified }
    }

    private fun scanLibraryDirect(): List<LibraryEntry> {
        val root = getPublicRootDir()
        if (!root.exists()) return emptyList()

        val entries = mutableListOf<LibraryEntry>()
        root.listFiles()?.forEach { child ->
            if (child.isDirectory) {
                val files = child.listFiles()
                    ?.filter { it.isFile && it.extension.lowercase() in SUPPORTED_EXTENSIONS }
                    ?.map { toMediaFile(it) }
                    ?.sortedBy { it.name.lowercase() }
                    .orEmpty()
                if (files.isNotEmpty()) {
                    entries += LibraryEntry.PlaylistFolder(
                        id = child.absolutePath,
                        name = child.name,
                        lastModified = files.maxOfOrNull { it.lastModified } ?: child.lastModified(),
                        folder = child,
                        children = files
                    )
                }
            } else if (child.isFile && child.extension.lowercase() in SUPPORTED_EXTENSIONS) {
                entries += toMediaFile(child)
            }
        }
        return entries.sortedByDescending { it.lastModified }
    }

    private fun toMediaFile(file: File): LibraryEntry.MediaFile =
        LibraryEntry.MediaFile(
            id = file.absolutePath,
            name = file.name,
            lastModified = file.lastModified(),
            extension = file.extension.lowercase(),
            sizeBytes = file.length(),
            mimeType = mimeTypeFor(file.extension),
            file = file,
            contentUri = null
        )

    private fun resolveShareableUri(context: Context, item: LibraryEntry.MediaFile): Uri? {
        item.contentUri?.let { return it }
        val file = item.file ?: return null
        return FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
    }

    fun openMedia(context: Context, item: LibraryEntry.MediaFile): Boolean {
        val uri = resolveShareableUri(context, item) ?: return false
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, item.mimeType)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return runCatching {
            context.startActivity(Intent.createChooser(intent, "Open with"))
            true
        }.getOrDefault(false)
    }

    fun shareMedia(context: Context, item: LibraryEntry.MediaFile): Boolean {
        val uri = resolveShareableUri(context, item) ?: return false
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = item.mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        return runCatching {
            val chooser = Intent.createChooser(intent, "Share ${item.name}").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(chooser)
            true
        }.getOrDefault(false)
    }

    suspend fun deleteMedia(context: Context, item: LibraryEntry.MediaFile): Boolean =
        withContext(Dispatchers.IO) {
            when {
                item.contentUri != null -> context.contentResolver.delete(item.contentUri, null, null) > 0
                item.file != null -> {
                    val deleted = item.file.delete()
                    if (deleted) {
                        MediaScannerConnection.scanFile(
                            context,
                            arrayOf(item.file.absolutePath),
                            null,
                            null
                        )
                    }
                    deleted
                }
                else -> false
            }
        }

    suspend fun deletePlaylistFolder(context: Context, folder: LibraryEntry.PlaylistFolder): Boolean =
        withContext(Dispatchers.IO) {
            var ok = true
            folder.children.forEach { child ->
                if (!deleteMedia(context, child)) ok = false
            }
            folder.folder?.deleteRecursively()
            ok
        }

    fun formatFileSize(bytes: Long): String {
        if (bytes < 1024) return "$bytes B"
        val kb = bytes / 1024.0
        if (kb < 1024) return "%.1f KB".format(kb)
        val mb = kb / 1024.0
        if (mb < 1024) return "%.1f MB".format(mb)
        return "%.2f GB".format(mb / 1024.0)
    }

    private fun mimeTypeFor(ext: String): String = when (ext.lowercase()) {
        "mp4" -> "video/mp4"
        "mp3" -> "audio/mpeg"
        "m4a" -> "audio/mp4"
        else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext.lowercase()) ?: "*/*"
    }

    private fun uniqueFile(dir: File, filename: String): File {
        var candidate = File(dir, filename)
        if (!candidate.exists()) return candidate
        val stem = filename.substringBeforeLast('.')
        val ext = filename.substringAfterLast('.', "")
        var counter = 1
        while (candidate.exists()) {
            candidate = File(dir, if (ext.isNotEmpty()) "$stem ($counter).$ext" else "$stem ($counter)")
            counter++
        }
        return candidate
    }
}
