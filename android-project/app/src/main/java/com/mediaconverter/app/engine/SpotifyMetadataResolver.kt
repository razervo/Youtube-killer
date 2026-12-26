package com.mediaconverter.app.engine

import com.mediaconverter.app.model.MediaPreview
import com.mediaconverter.app.model.MediaSourceType
import com.mediaconverter.app.model.SpotifyTrack
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * Resolves PUBLIC Spotify track, album, and playlist metadata (title, artist,
 * album, cover art, and tracklist) without any login, API key, or DRM bypass.
 * Matched tracks are fetched on-device via yt-dlp ytsearch1 audio search.
 */
object SpotifyMetadataResolver {

    private val urlRegex = Regex(
        """https?://open\.spotify\.com/(?:intl-[a-z-]+/)?(track|album|playlist)/([A-Za-z0-9]+)""",
        RegexOption.IGNORE_CASE
    )
    private val uriRegex = Regex(
        """spotify:(track|album|playlist):([A-Za-z0-9]+)""",
        RegexOption.IGNORE_CASE
    )
    private val nextDataRegex = Regex(
        """<script\s+id="__NEXT_DATA__"\s+type="application/json"[^>]*>(.*?)</script>""",
        setOf(RegexOption.DOT_MATCHES_ALL, RegexOption.IGNORE_CASE)
    )

    data class SpotifyRef(val kind: String, val id: String)

    fun parseSpotifyUrl(rawUrl: String): SpotifyRef? {
        val trimmed = rawUrl.trim()
        urlRegex.find(trimmed)?.let { match ->
            return SpotifyRef(match.groupValues[1].lowercase(), match.groupValues[2])
        }
        uriRegex.find(trimmed)?.let { match ->
            return SpotifyRef(match.groupValues[1].lowercase(), match.groupValues[2])
        }
        return null
    }

    fun isSpotifyUrl(rawUrl: String): Boolean = parseSpotifyUrl(rawUrl) != null

    suspend fun resolve(rawUrl: String): Result<MediaPreview> = withContext(Dispatchers.IO) {
        runCatching {
            val ref = parseSpotifyUrl(rawUrl)
                ?: error("Unsupported Spotify URL. Use a track, album, or playlist link.")

            val embedResult = runCatching { fetchFromEmbed(ref, rawUrl.trim()) }.getOrNull()
            if (embedResult != null && embedResult.spotifyTracks.isNotEmpty()) {
                return@runCatching embedResult
            }

            if (ref.kind == "track") {
                val oEmbed = fetchFromOEmbed(rawUrl.trim())
                if (oEmbed != null) return@runCatching oEmbed
            }

            error(
                "Could not read public metadata for this Spotify ${ref.kind}. " +
                    "Make sure the link is public and try again."
            )
        }
    }

    private fun fetchFromEmbed(ref: SpotifyRef, originalUrl: String): MediaPreview? {
        val embedUrl = "https://open.spotify.com/embed/${ref.kind}/${ref.id}"
        val html = httpGet(embedUrl) ?: return null
        val jsonText = nextDataRegex.find(html)?.groupValues?.getOrNull(1) ?: return null

        val root = JSONObject(jsonText)
        val entity = root
            .optJSONObject("props")
            ?.optJSONObject("pageProps")
            ?.optJSONObject("state")
            ?.optJSONObject("data")
            ?.optJSONObject("entity")
            ?: return null

        val title = entity.optString("title").ifBlank { entity.optString("name") }.ifBlank { "Spotify ${ref.kind}" }
        val subtitle = entity.optString("subtitle")
        val coverUrl = extractBestCover(entity)

        val tracks = mutableListOf<SpotifyTrack>()
        when (ref.kind) {
            "track" -> {
                val artistNames = extractArtists(entity).ifBlank { subtitle }
                val durationMs = entity.optLong("duration", -1L).takeIf { it > 0 }
                tracks += SpotifyTrack(
                    title = title,
                    artist = artistNames,
                    album = title,
                    coverUrl = coverUrl,
                    durationMs = durationMs
                )
            }
            "album", "playlist" -> {
                val trackList = entity.optJSONArray("trackList") ?: JSONArray()
                for (i in 0 until trackList.length()) {
                    val item = trackList.optJSONObject(i) ?: continue
                    val trackTitle = item.optString("title").ifBlank { continue }
                    val trackArtist = item.optString("subtitle").replace('\u00A0', ' ').trim()
                    val durationMs = item.optLong("duration", -1L).takeIf { it > 0 }
                    tracks += SpotifyTrack(
                        title = trackTitle,
                        artist = trackArtist,
                        album = title,
                        coverUrl = coverUrl,
                        durationMs = durationMs
                    )
                }
            }
        }

        val sourceType = when (ref.kind) {
            "track" -> MediaSourceType.SPOTIFY_TRACK
            "album" -> MediaSourceType.SPOTIFY_ALBUM
            else -> MediaSourceType.SPOTIFY_PLAYLIST
        }

        val uploader = when (ref.kind) {
            "track" -> tracks.firstOrNull()?.artist?.ifBlank { "Spotify" } ?: "Spotify"
            else -> subtitle.ifBlank { "Spotify ${ref.kind.replaceFirstChar { it.uppercase() }}" }
        }

        return MediaPreview(
            url = originalUrl,
            title = title,
            uploader = uploader,
            thumbnailUrl = coverUrl,
            sourceType = sourceType,
            isPlaylist = ref.kind != "track",
            playlistCount = tracks.size,
            durationSeconds = if (ref.kind == "track") {
                tracks.firstOrNull()?.durationMs?.div(1000L)
            } else {
                null
            },
            spotifyTracks = tracks
        )
    }

    private fun fetchFromOEmbed(originalUrl: String): MediaPreview? {
        val encoded = URLEncoder.encode(originalUrl, "UTF-8")
        val jsonText = httpGet("https://open.spotify.com/oembed?url=$encoded") ?: return null
        val json = JSONObject(jsonText)
        val rawTitle = json.optString("title").ifBlank { return null }
        val thumb = json.optString("thumbnail_url").takeIf { it.isNotBlank() }

        return MediaPreview(
            url = originalUrl,
            title = rawTitle,
            uploader = json.optString("author_name").ifBlank { "Spotify" },
            thumbnailUrl = thumb,
            sourceType = MediaSourceType.SPOTIFY_TRACK,
            isPlaylist = false,
            playlistCount = 1,
            durationSeconds = null,
            spotifyTracks = listOf(
                SpotifyTrack(
                    title = rawTitle,
                    artist = json.optString("author_name"),
                    album = rawTitle,
                    coverUrl = thumb
                )
            )
        )
    }

    private fun extractBestCover(entity: JSONObject): String? {
        val sources = entity
            .optJSONObject("visualIdentity")
            ?.optJSONArray("image")
            ?: entity.optJSONObject("coverArt")?.optJSONArray("sources")
            ?: return null

        var bestUrl: String? = null
        var bestWidth = -1
        for (i in 0 until sources.length()) {
            val obj = sources.optJSONObject(i) ?: continue
            val url = obj.optString("url").takeIf { it.startsWith("https://") } ?: continue
            val width = obj.optInt("maxWidth", obj.optInt("width", 0))
            if (width >= bestWidth) {
                bestWidth = width
                bestUrl = url
            }
        }
        return bestUrl
    }

    private fun extractArtists(entity: JSONObject): String {
        val artists = entity.optJSONArray("artists") ?: return ""
        val names = mutableListOf<String>()
        for (i in 0 until artists.length()) {
            val name = artists.optJSONObject(i)?.optString("name")?.takeIf { it.isNotBlank() }
            if (name != null) names += name
        }
        return names.joinToString(", ")
    }

    private fun httpGet(urlString: String): String? {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 10_000
            readTimeout = 12_000
            instanceFollowRedirects = true
            setRequestProperty(
                "User-Agent",
                "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
            )
        }
        return try {
            if (conn.responseCode in 200..299) {
                conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
            } else {
                null
            }
        } finally {
            conn.disconnect()
        }
    }
}
