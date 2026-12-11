import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

type Body = { action?: unknown; classId?: unknown; lessonId?: unknown; query?: unknown; videoId?: unknown };
type YouTubeSearchResponse = {
  items?: Array<{ id?: { kind?: string; videoId?: string }; snippet?: { title?: string; channelTitle?: string; thumbnails?: Record<string, { url?: string }> } }>;
  error?: { message?: string };
};
type YouTubeVideoResponse = {
  items?: Array<{ id?: string; snippet?: { title?: string; channelTitle?: string; thumbnails?: Record<string, { url?: string }> }; contentDetails?: { duration?: string }; status?: { privacyStatus?: string } }>;
  error?: { message?: string };
};

const baseHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

function response(status: number, payload: Record<string, unknown>, origin?: string) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...baseHeaders, ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function durationSeconds(value: string | undefined): number | null {
  if (!value) return null;
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
  if (!match) return null;
  const seconds = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  return seconds > 0 && seconds <= 86_400 ? seconds : null;
}

function officialThumbnail(thumbnails: Record<string, { url?: string }> | undefined): string | null {
  const candidates = ['high', 'medium', 'default', 'standard', 'maxres'];
  for (const key of candidates) {
    const raw = thumbnails?.[key]?.url;
    if (!raw) continue;
    try {
      const url = new URL(raw);
      if (url.protocol === 'https:' && url.hostname === 'i.ytimg.com') return url.toString();
    } catch { /* try the next API-provided thumbnail */ }
  }
  return null;
}

async function youtubeRequest<T>(endpoint: 'search' | 'videos', params: Record<string, string>, apiKey: string): Promise<T> {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  url.searchParams.set('key', apiKey);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const result = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { Accept: 'application/json' } });
  const body = await result.json().catch(() => ({})) as T & { error?: { message?: string } };
  if (!result.ok) throw new Error(body.error?.message || `YouTube Data API returned HTTP ${result.status}`);
  return body;
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin') ?? '';
  const configuredOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean);
  const localOrigins = Deno.env.get('ALLOW_LOCAL_ORIGINS') === 'true' ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : [];
  const originAllowed = !origin || configuredOrigins.includes(origin) || localOrigins.includes(origin);
  if (!originAllowed) return response(403, { error: 'Origin ini tidak diizinkan.' });
  if (request.method === 'OPTIONS') return new Response('ok', { headers: { ...baseHeaders, ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}) } });
  if (request.method !== 'POST') return response(405, { error: 'Method tidak diizinkan.' }, origin);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !youtubeApiKey) {
    return response(503, { error: 'Library video belum dikonfigurasi. Admin perlu menyiapkan secret YouTube dan Supabase pada Edge Function.' }, origin);
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return response(401, { error: 'Sesi autentikasi diperlukan.' }, origin);

  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > 16_384) return response(413, { error: 'Request terlalu besar.' }, origin);
  let parsedBody: Body;
  try {
    const raw = await request.json();
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return response(400, { error: 'Body harus berupa objek JSON.' }, origin);
    parsedBody = raw as Body;
  } catch {
    return response(400, { error: 'Body JSON tidak valid.' }, origin);
  }

  const classId = typeof parsedBody.classId === 'string' ? parsedBody.classId : '';
  if (!uuidPattern.test(classId)) return response(400, { error: 'ID kelas tidak valid.' }, origin);

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await caller.auth.getUser();
  if (authError || !authData.user) return response(401, { error: 'Sesi tidak valid atau sudah kedaluwarsa.' }, origin);
  const { data: canManageClass, error: roleError } = await caller.rpc('dkv_is_teacher', { target_class: classId });
  if (roleError || canManageClass !== true) return response(403, { error: 'Pencarian dan pengelolaan video hanya tersedia bagi Guru kelas atau Super Admin.' }, origin);

  const service = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    if (parsedBody.action === 'search') {
      const query = typeof parsedBody.query === 'string' ? parsedBody.query.trim() : '';
      if (query.length < 2 || query.length > 100 || /[\u0000-\u001f\u007f]/.test(query)) return response(400, { error: 'Kata pencarian harus 2–100 karakter.' }, origin);

      const search = await youtubeRequest<YouTubeSearchResponse>('search', {
        part: 'snippet', type: 'video', maxResults: '8', safeSearch: 'strict', order: 'relevance', relevanceLanguage: 'id', q: query,
      }, youtubeApiKey);
      const ids = [...new Set((search.items ?? []).filter((item) => item.id?.kind === 'youtube#video' && item.id.videoId && videoIdPattern.test(item.id.videoId)).map((item) => item.id!.videoId!))];
      if (!ids.length) return response(200, { results: [] }, origin);
      const details = await youtubeRequest<YouTubeVideoResponse>('videos', { part: 'snippet,contentDetails,status', id: ids.join(',') }, youtubeApiKey);
      const detailMap = new Map((details.items ?? []).filter((item) => item.id && (item.status?.privacyStatus === 'public' || item.status?.privacyStatus === 'unlisted')).map((item) => [item.id!, item]));
      const results = (search.items ?? []).flatMap((item) => {
        const videoId = item.id?.videoId;
        const detail = videoId ? detailMap.get(videoId) : undefined;
        const title = detail?.snippet?.title;
        const channelTitle = detail?.snippet?.channelTitle;
        const thumbnailUrl = officialThumbnail(detail?.snippet?.thumbnails);
        if (!videoId || !videoIdPattern.test(videoId) || !detail || !title || !channelTitle || !thumbnailUrl) return [];
        return [{ videoId, title, channelTitle, thumbnailUrl, videoUrl: `https://www.youtube.com/watch?v=${videoId}`, durationSeconds: durationSeconds(detail.contentDetails?.duration), verifiedAt: new Date().toISOString() }];
      });
      return response(200, { results }, origin);
    }

    if (parsedBody.action === 'add') {
      const videoId = typeof parsedBody.videoId === 'string' ? parsedBody.videoId : '';
      const lessonId = parsedBody.lessonId === null || parsedBody.lessonId === undefined ? null : typeof parsedBody.lessonId === 'string' ? parsedBody.lessonId : '';
      if (!videoIdPattern.test(videoId)) return response(400, { error: 'ID video tidak valid.' }, origin);
      if (lessonId !== null && !uuidPattern.test(lessonId)) return response(400, { error: 'ID materi tidak valid.' }, origin);
      if (lessonId) {
        const { data: lesson, error: lessonError } = await caller.from('lessons').select('id').eq('id', lessonId).eq('class_id', classId).maybeSingle();
        if (lessonError || !lesson) return response(400, { error: 'Materi tidak ditemukan di kelas terpilih.' }, origin);
      }

      const verified = await youtubeRequest<YouTubeVideoResponse>('videos', { part: 'snippet,contentDetails,status', id: videoId }, youtubeApiKey);
      const item = verified.items?.find((candidate) => candidate.id === videoId && (candidate.status?.privacyStatus === 'public' || candidate.status?.privacyStatus === 'unlisted'));
      const title = item?.snippet?.title;
      const channelTitle = item?.snippet?.channelTitle;
      const thumbnailUrl = officialThumbnail(item?.snippet?.thumbnails);
      if (!item || !title || !channelTitle || !thumbnailUrl) return response(404, { error: 'Video tidak ditemukan, private, atau metadata API tidak lengkap.' }, origin);

      const { data: video, error } = await service.from('video_tutorials').insert({
        class_id: classId,
        lesson_id: lessonId,
        provider: 'youtube',
        provider_video_id: videoId,
        title,
        channel_title: channelTitle,
        thumbnail_url: thumbnailUrl,
        video_url: `https://www.youtube.com/watch?v=${videoId}`,
        duration_seconds: durationSeconds(item.contentDetails?.duration),
        verified_at: new Date().toISOString(),
        published: false,
        added_by: authData.user.id,
      }).select('*').single();
      if (error) {
        if (error.code === '23505') return response(409, { error: 'Video ini sudah ada di library kelas.' }, origin);
        console.error('Unable to persist verified video:', error.message);
        return response(502, { error: 'Metadata terverifikasi, tetapi record video gagal disimpan.' }, origin);
      }
      return response(200, { video }, origin);
    }

    return response(400, { error: 'Aksi library tidak dikenali.' }, origin);
  } catch (error) {
    console.error('YouTube Data API request failed:', error instanceof Error ? error.message : String(error));
    return response(502, { error: 'YouTube Data API tidak dapat memvalidasi video saat ini. Coba lagi nanti.' }, origin);
  }
});
