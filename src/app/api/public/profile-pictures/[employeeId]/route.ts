import { NextResponse } from "next/server";

import { withApi } from "@/server/http/with-api";
import { getPublicProfilePicture } from "@/server/services/profile-picture.service";

export const GET = withApi<{ employeeId: string }>(
  {},
  async (request, { params }) => {
    const picture = await getPublicProfilePicture(params.employeeId);
    const etag = `"${picture.version}"`;
    const requestedVersion = request.nextUrl.searchParams.get("v");
    const cacheControl =
      requestedVersion === picture.version
        ? "public, max-age=31536000, immutable"
        : "public, max-age=60, must-revalidate";

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: etag, "Cache-Control": cacheControl },
      });
    }

    return new NextResponse(new Uint8Array(picture.data), {
      status: 200,
      headers: {
        "Content-Type": picture.contentType,
        "Content-Length": String(picture.data.length),
        "Cache-Control": cacheControl,
        ETag: etag,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
);
