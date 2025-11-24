import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CORRECT_PASSWORD = process.env.INTERNAL_DOCS_PASSWORD || 'sghs-internal-2024';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();

    if (password === CORRECT_PASSWORD) {
      const response = NextResponse.json({ success: true });

      // Set cookie that expires in 30 days
      response.cookies.set('sghs_internal_access', password, {
        path: '/',
        maxAge: 30 * 24 * 60 * 60, // 30 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      return response;
    }

    return NextResponse.json(
      { error: 'Invalid password' },
      { status: 401 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    );
  }
}

