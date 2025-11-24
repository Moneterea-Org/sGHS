import { NextRequest } from "next/server";

import { authMiddleware } from "./middleware/auth-middleware";

export async function middleware(req: NextRequest) {
  // authMiddleware always returns a NextResponse
  return await authMiddleware(req);
}

export const config = {
  matcher: [
    "/platform/:path*",
    "/dashboard/:path*",
    "/auth/login",
  ],
};
