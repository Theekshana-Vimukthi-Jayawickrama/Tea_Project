import { GetObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";

export const runtime = "nodejs";
const assets: Record<string, string> = {
  "harvest-loop.mp4": "video/mp4",
};

export async function GET(request: Request, context: { params: Promise<{ asset: string }> }) {
  const { asset } = await context.params;
  if (!Object.hasOwn(assets, asset)) return new Response(null, { status: 404 });
  const range = request.headers.get("range");
  if (range && (!/^bytes=(?:\d+-\d*|-\d+)$/.test(range) || range.length > 45)) {
    return new Response(null, { status: 416 });
  }

  const { R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_MEDIA_BASE } = process.env;
  if (R2_PUBLIC_MEDIA_BASE) {
    try {
      const origin = new URL(R2_PUBLIC_MEDIA_BASE);
      if (origin.protocol !== "https:" || origin.username || origin.password) return new Response(null, { status: 503 });
      return Response.redirect(new URL("sabra/" + asset, origin.toString().replace(/\/?$/, "/")), 307);
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  if (!R2_ACCOUNT_ID || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    return new Response(null, { status: 404 });
  }

  const r2 = new S3Client({
    region: "auto",
    endpoint: "https://" + R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });
  try {
    const object = await r2.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: "sabra/" + asset, Range: range ?? undefined }), {
      abortSignal: request.signal,
    });
    if (!object.Body) return new Response(null, { status: 404 });
    const headers = new Headers({
      "Content-Type": assets[asset],
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "Accept-Ranges": "bytes",
    });
    if (object.ContentLength !== undefined) headers.set("Content-Length", String(object.ContentLength));
    if (object.ContentRange) headers.set("Content-Range", object.ContentRange);
    if (object.ETag) headers.set("ETag", object.ETag);
    return new Response(object.Body.transformToWebStream(), { status: object.ContentRange ? 206 : 200, headers });
  } catch (error) {
    if (error instanceof S3ServiceException) {
      const status = error.$metadata.httpStatusCode;
      if (status === 404 || status === 416) return new Response(null, { status });
    }
    return new Response(null, { status: 503 });
  }
}
