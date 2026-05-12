import { getCAPIData, processInventario } from '@/lib/capi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get('refresh') === '1';

  try {
    const rawData = await getCAPIData(forceRefresh);
    const inventario = processInventario(rawData);

    return Response.json({
      success: true,
      count: inventario.length,
      data: inventario,
      _meta: rawData._meta,
    });
  } catch (err) {
    return Response.json(
      { error: true, message: err.message },
      { status: 503 }
    );
  }
}
