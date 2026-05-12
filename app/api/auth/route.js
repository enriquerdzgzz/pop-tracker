import { cookies } from 'next/headers';

const PASSWORDS = {
  POPVIEW2026: 'viewer',
  POPTRACKER2026: 'admin',
};

export async function POST(request) {
  const { password } = await request.json();
  const role = PASSWORDS[password];

  if (!role) {
    return Response.json({ error: true, message: 'Password incorrecto' }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set('pop-role', role, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    sameSite: 'lax',
  });

  return Response.json({ success: true, role });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete('pop-role');
  return Response.json({ success: true });
}

export async function GET() {
  const cookieStore = await cookies();
  const role = cookieStore.get('pop-role')?.value || null;
  return Response.json({ role });
}
