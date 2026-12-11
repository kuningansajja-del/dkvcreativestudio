import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
};
const MAX_ENTRIES = 48;
const SIGNED_URL_SECONDS = 120;
const allowedProjectTypes = new Set(['photography', 'photojournalism', 'product-photography', 'short-film', 'videography', 'live-streaming']);

type PortfolioRow = {
  id: string;
  project_id: string | null;
  public_title: string;
  public_description: string;
  credit_line: string;
  cover_asset_id: string | null;
  rights_confirmed: boolean;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  published_at: string | null;
};

type ProjectRow = { id: string; project_type: string };
type AssetRow = { id: string; project_id: string; storage_path: string; mime_type: string };

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: HEADERS });
  if (request.method !== 'GET' && request.method !== 'POST') return json(405, { error: 'Method tidak diizinkan.' });

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) return json(503, { error: 'Showcase publik belum dikonfigurasi pada server.' });

  const service = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data: rows, error: listError } = await service.from('portfolio_items')
      .select('id,project_id,public_title,public_description,credit_line,cover_asset_id,rights_confirmed,status,reviewed_by,reviewed_at,published_at')
      .eq('status', 'published')
      .not('project_id', 'is', null)
      .not('cover_asset_id', 'is', null)
      .not('published_at', 'is', null)
      .not('reviewed_by', 'is', null)
      .order('published_at', { ascending: false })
      .limit(MAX_ENTRIES);
    if (listError) throw listError;

    const items = (rows ?? []) as PortfolioRow[];
    if (!items.length) return json(200, { entries: [] });
    const projectIds = [...new Set(items.flatMap((item) => item.project_id ? [item.project_id] : []))];
    const assetIds = [...new Set(items.flatMap((item) => item.cover_asset_id ? [item.cover_asset_id] : []))];
    const [{ data: projects, error: projectError }, { data: assets, error: assetError }] = await Promise.all([
      service.from('creative_projects').select('id,project_type').in('id', projectIds),
      service.from('creative_project_assets').select('id,project_id,storage_path,mime_type').in('id', assetIds),
    ]);
    if (projectError) throw projectError;
    if (assetError) throw assetError;
    const projectById = new Map(((projects ?? []) as ProjectRow[]).map((project) => [project.id, project]));
    const assetById = new Map(((assets ?? []) as AssetRow[]).map((asset) => [asset.id, asset]));

    const entries = await Promise.all(items.map(async (item) => {
      if (!item.project_id || !item.cover_asset_id || item.status !== 'published' || !item.reviewed_by || !item.reviewed_at || !item.published_at || item.rights_confirmed !== true) return null;
      const project = projectById.get(item.project_id);
      const asset = assetById.get(item.cover_asset_id);
      if (!project || !allowedProjectTypes.has(project.project_type) || !asset || asset.project_id !== item.project_id || !['image/jpeg', 'image/png', 'image/webp'].includes(asset.mime_type)) return null;

      // Recheck all stage approvals, project completion, assessment/reflection coverage, presentation,
      // cover ownership, rights confirmation, and every member's current public consent on each read.
      const { data: ready, error: readinessError } = await service.rpc('dkv_project_portfolio_ready', {
        p_project_id: item.project_id,
        p_cover_asset_id: item.cover_asset_id,
        p_rights_confirmed: item.rights_confirmed,
      });
      if (readinessError || ready !== true) return null;

      const { data: signed, error: signedError } = await service.storage.from('dkv-projects').createSignedUrl(asset.storage_path, SIGNED_URL_SECONDS);
      if (signedError || !signed?.signedUrl) return null;
      return {
        id: item.id,
        title: item.public_title,
        description: item.public_description,
        creditLine: item.credit_line,
        projectType: project.project_type,
        coverUrl: signed.signedUrl,
        publishedAt: item.published_at,
      };
    }));

    return json(200, { entries: entries.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)) });
  } catch (error) {
    console.error('Creative showcase request failed:', error instanceof Error ? error.message : String(error));
    return json(502, { error: 'Showcase belum dapat dimuat. Coba lagi sebentar.' });
  }
});
