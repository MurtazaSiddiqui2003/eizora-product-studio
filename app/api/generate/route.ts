import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const ALLOWED_BACKGROUNDS = ["Custom scene"];
const ALLOWED_STYLES = ["Studio product photo", "Lifestyle scene", "Editorial campaign", "Marketplace listing", "Minimal product scene"];

function safeText(value: FormDataEntryValue | null, fallback: string, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}

export async function POST(request: NextRequest) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return NextResponse.json({ error: "Image generation is not connected. Add your Cloudflare Account ID and Workers AI API token to the deployment environment." }, { status: 503 });
  }

  try {
    const formData = await request.formData();
    const image = formData.get("image");
    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Please upload a product image first." }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
      return NextResponse.json({ error: "Use a JPG, PNG or WEBP image." }, { status: 400 });
    }
    if (image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "This image is larger than 4 MB. Please choose a smaller image." }, { status: 413 });
    }

    const background = safeText(formData.get("background"), "Custom scene", 40);
    const style = safeText(formData.get("style"), "Studio product photo", 50);
    const ratio = safeText(formData.get("ratio"), "1:1", 10);
    const customPrompt = safeText(formData.get("prompt"), "", 1200);

    if (!ALLOWED_BACKGROUNDS.includes(background)) {
      return NextResponse.json({ error: "This background is created locally and does not need AI generation." }, { status: 400 });
    }
    if (!ALLOWED_STYLES.includes(style)) {
      return NextResponse.json({ error: "Choose a supported photography style." }, { status: 400 });
    }

    const scene = background === "Isolated product cutout"
      ? "a seamless neutral light-grey photography sweep, subtle natural studio floor, soft grounded shadow, completely empty"
      : ({
          "Studio product photo": "a premium minimal photography studio, soft diffused key light, subtle natural shadows, elegant neutral surface",
          "Lifestyle scene": "a tasteful realistic lifestyle environment, natural daylight, calm uncluttered styling, suitable for a premium ecommerce product",
          "Editorial campaign": "a refined high-end editorial campaign set, sophisticated materials, cinematic but believable soft lighting",
          "Marketplace listing": "a clean bright commercial photography studio, neutral seamless background, even lighting",
          "Minimal product scene": "a very simple understated studio environment, pale neutral background, soft natural shadow, generous empty space",
        }[style] || "a premium minimal photography studio");

    const prompt = [
      "Generate only an empty commercial product-photography background plate.",
      "IMPORTANT: absolutely no products, objects, people, mannequins, clothing, packaging, text, logos, labels, watermarks, furniture or props.",
      `Scene: ${scene}.`,
      `Compose a clean centered open area for a product image in a ${ratio} aspect ratio.`,
      customPrompt ? `Creative direction for the environment only: ${customPrompt}.` : "",
      "Photorealistic, high quality, realistic lighting and perspective, understated background that will not compete with a product placed on top.",
    ].filter(Boolean).join(" ");

    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`;
    const providerResponse = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: prompt.slice(0, 2048), steps: 4 }),
      cache: "no-store",
    });

    if (!providerResponse.ok) {
      const raw = await providerResponse.text();
      console.error("Cloudflare FLUX background generation error:", providerResponse.status, raw.slice(0, 1000));
      let code: number | undefined;
      let detail = "";
      try {
        const parsed = JSON.parse(raw) as { errors?: Array<{ code?: number; message?: string }> };
        code = parsed.errors?.[0]?.code;
        detail = parsed.errors?.[0]?.message || "";
      } catch { /* Provider did not return JSON. */ }

      let message = "Cloudflare could not generate the background. Please try again.";
      if (providerResponse.status === 401 || code === 10000) {
        message = "Cloudflare could not authenticate the API token. Check the configured token and Workers AI Read permission.";
      } else if (code === 3036) {
        message = "The Cloudflare Workers AI daily free allocation has been reached. Try again after it resets.";
      } else if (code === 5035) {
        message = "This model requires a paid Cloudflare plan. No upgrade has been made.";
      } else if (providerResponse.status === 403) {
        message = "Your Cloudflare account does not currently have permission to use FLUX.1 Schnell.";
      }
      return NextResponse.json({ error: message, ...(process.env.NODE_ENV === "development" && detail ? { detail } : {}) }, { status: 502 });
    }

    const payload = await providerResponse.json() as { success?: boolean; errors?: Array<{ message?: string }>; result?: { image?: string } };
    const encoded = payload.result?.image;
    if (payload.success === false || !encoded) {
      throw new Error(payload.errors?.[0]?.message || "Cloudflare returned no background image.");
    }

    const bytes = Buffer.from(encoded, "base64");
    if (!bytes.length) throw new Error("The generated background was empty.");

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": 'inline; filename="eizora-generated-background.jpg"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Product background generation failed:", error);
    return NextResponse.json({ error: "We couldn't create the background. Please try again." }, { status: 500 });
  }
}
