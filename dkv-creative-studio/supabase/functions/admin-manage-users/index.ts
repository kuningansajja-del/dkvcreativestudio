import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

type Role = 'admin' | 'guru' | 'siswa';
const validRoles = new Set<Role>(['admin', 'guru', 'siswa']);
const baseHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};

function response(status: number, payload: Record<string, unknown>, origin?: string) {
  const allowed = origin ? { 'Access-Control-Allow-Origin': origin } : {};
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...baseHeaders, ...allowed, 'Content-Type': 'application/json; charset=utf-8' },
  });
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
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return response(503, { error: 'Admin service belum dikonfigurasi pada Supabase Edge Function.' }, origin);
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return response(401, { error: 'Sesi autentikasi diperlukan.' }, origin);

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return response(401, { error: 'Sesi tidak valid atau sudah kedaluwarsa.' }, origin);

  const { data: callerProfile, error: profileError } = await callerClient
    .from('profiles')
    .select('id,role')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (profileError || callerProfile?.role !== 'admin') {
    return response(403, { error: 'Aksi ini hanya untuk Super Admin yang terverifikasi.' }, origin);
  }

  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > 16_384) return response(413, { error: 'Request terlalu besar.' }, origin);
  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return response(400, { error: 'Body JSON tidak valid.' }, origin);
  }
  if (typeof parsedBody !== 'object' || parsedBody === null || Array.isArray(parsedBody)) {
    return response(400, { error: 'Body harus berupa objek JSON.' }, origin);
  }
  const body = parsedBody as Record<string, unknown>;

  const service = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const action = body.action;

  if (action === 'list') {
    const page = Math.max(1, Math.min(1000, Math.floor(Number(body.page) || 1)));
    const perPage = 50;
    const { data, error } = await service.auth.admin.listUsers({ page, perPage });
    if (error) return response(502, { error: 'Direktori Auth gagal dimuat.', detail: error.message }, origin);
    const authUsers = data.users;
    if (!authUsers.length) return response(200, { users: [], page, hasMore: false }, origin);
    const ids = authUsers.map((user) => user.id);
    const { data: profiles, error: profilesError } = await service
      .from('profiles')
      .select('id,full_name,role,created_at')
      .in('id', ids);
    if (profilesError) return response(502, { error: 'Profil pengguna gagal dimuat.', detail: profilesError.message }, origin);
    const byId = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const users = authUsers.map((user) => {
      const profile = byId.get(user.id);
      return {
        id: user.id,
        email: user.email ?? '',
        full_name: profile?.full_name ?? String(user.user_metadata?.full_name ?? ''),
        role: profile?.role ?? 'siswa',
        created_at: user.created_at,
        email_confirmed_at: user.email_confirmed_at ?? null,
      };
    });
    return response(200, { users, page, hasMore: authUsers.length === perPage }, origin);
  }

  if (action === 'set-role') {
    const userId = typeof body.userId === 'string' ? body.userId : '';
    const role = body.role;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) || !validRoles.has(role as Role)) {
      return response(400, { error: 'User ID atau role tidak valid.' }, origin);
    }
    if (userId === authData.user.id) return response(400, { error: 'Super Admin tidak dapat mengubah role akunnya sendiri.' }, origin);

    const { error } = await service.rpc('dkv_admin_set_role', {
      p_target_user_id: userId,
      p_target_role: role as Role,
      p_actor_id: authData.user.id,
    });
    if (error) {
      if (error.message.includes('last Super Admin')) return response(409, { error: 'Role Super Admin terakhir tidak dapat dicabut.' }, origin);
      if (error.message.includes('Target profile does not exist')) return response(404, { error: 'Profil pengguna tidak ditemukan.' }, origin);
      if (error.message.includes('Acting account is not a Super Admin')) return response(403, { error: 'Akun tidak lagi memiliki akses Super Admin.' }, origin);
      return response(502, { error: 'Role gagal diperbarui.', detail: error.message }, origin);
    }
    return response(200, { success: true }, origin);
  }

  if (action === 'invite') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const role = body.role;
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2 || fullName.length > 100 || !validRoles.has(role as Role)) {
      return response(400, { error: 'Nama, email, atau role undangan tidak valid.' }, origin);
    }
    const { data, error } = await service.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName } });
    if (error || !data.user) return response(409, { error: 'Undangan tidak berhasil dibuat.', detail: error?.message ?? 'User tidak dikembalikan.' }, origin);

    const { data: updatedProfile, error: updateError } = await service.from('profiles').update({ full_name: fullName, role: role as Role }).eq('id', data.user.id).select('id').maybeSingle();
    if (updateError || !updatedProfile) {
      return response(502, { error: 'Undangan terkirim, tetapi profil/role belum dapat diverifikasi. Periksa profil melalui tooling tepercaya.', detail: updateError?.message ?? 'Profil tidak ditemukan.', email }, origin);
    }
    return response(200, { success: true, email }, origin);
  }

  return response(400, { error: 'Aksi tidak dikenali.' }, origin);
});
