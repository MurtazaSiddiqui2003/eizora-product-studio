import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "@cf/runwayml/stable-diffusion-v1-5-img2img";
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const RATIO_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "1:1": { width: 768, height: 768 },
  "2:3": { width: 768, height: 1152 },
  "3:4": { width: 768, height: 1024 },
  "4:5": { width: 768, height: 960 },
  "16:9": { width: 1152, height: 648 },
};

const ALLOWED_BACKGROUNDS = ["Keep original", "Pure white", "Soft light grey", "Isolated product cutout", "Custom scene"];
const ALLOWED_STYLES = ["Studio product photo", "Lifestyle scene", "Editorial campaign", "Marketplace listing", "On-model photography"];
const PRESERVATION_LABELS: Record<string, string> = {
  shape: "the exact product shape and proportions",
  color: "the original colors and tones",
  print: "the original prints, patterns and textures",
  logo: "all logos, labels and readable text",
  details: "small design details, stitching and construction",
};

function safeText(value: FormDataEntryValue | null, fallback: string, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}

export async function POST(request: NextRequest) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return NextResponse.json(
      { error: "Image generation is not connected yet. Add your Cloudflare account ID and Workers AI API token (Workers AI Read permission) to the deployment environment." },
      { status: 503 },
    );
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

    const backgroundInput = safeText(formData.get("background"), "Pure white", 40);
    const styleInput = safeText(formData.get("style"), "Studio product photo", 50);
    const ratioInput = safeText(formData.get("ratio"), "1:1", 10);
    const customPrompt = safeText(formData.get("prompt"), "", 1200);
    const background = ALLOWED_BACKGROUNDS.includes(backgroundInput) ? backgroundInput : "Pure white";
    const style = ALLOWED_STYLES.includes(styleInput) ? styleInput : "Studio product photo";
    const dimensions = RATIO_DIMENSIONS[ratioInput] ?? RATIO_DIMENSIONS["1:1"];

    let preserve: Record<string, boolean> = {};
    try {
      const parsed = JSON.parse(safeText(formData.get("preserve"), "{}", 500)) as Record<string, unknown>;
      preserve = Object.fromEntries(
        Object.entries(PRESERVATION_LABELS).map(([key]) => [key, parsed[key] === true]),
      );
    } catch {
      preserve = {};
    }

    const preservationInstructions = Object.entries(PRESERVATION_LABELS)
      .filter(([key]) => preserve[key])
      .map(([, label]) => label);

    const backgroundDescription: Record<string, string> = {
      "Keep original": "retain the original background with minimal changes",
      "Pure white": "a seamless pure white studio background",
      "Soft light grey": "a clean soft light grey studio background",
      "Isolated product cutout": "a clean isolated product cutout on a plain neutral background",
      "Custom scene": "a realistic contextual scene that supports the product without distracting from it",
    };

    const styleDescription: Record<string, string> = {
      "Studio product photo": "professional commercial studio product photography with soft controlled lighting",
      "Lifestyle scene": "a natural, realistic lifestyle product photograph",
      "Editorial campaign": "a premium editorial campaign photograph with refined art direction",
      "Marketplace listing": "a clean marketplace-ready product photograph with clear visibility",
      "On-model photography": "a realistic fashion or lifestyle photograph showing the product in use or being worn",
    };

    const prompt = [
      "Create a professional e-commerce product photograph using the supplied image as the visual reference.",
      "The uploaded product is the subject and source of truth. Keep it recognizable and as close to the reference as possible.",
      preservationInstructions.length
        ? `Carefully preserve ${preservationInstructions.join(", ")}.`
        : "Avoid unnecessary changes to the product's design or appearance.",
      `Photography direction: ${styleDescription[style]}.`,
      `Background direction: ${backgroundDescription[background]}.`,
      `Compose the image for a ${ratioInput} aspect ratio.`,
      customPrompt ? `Additional creative direction: ${customPrompt}` : "",
      "Do not add extra products, invented branding, watermarks, captions, borders or decorative text.",
      "Keep the product clearly visible, well-lit, correctly proportioned and commercially presentable.",
    ].filter(Boolean).join(" ");

    const imageBase64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`;

    const providerResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        image_b64: imageBase64,
        negative_prompt: "different product, altered logo, changed text, wrong color, distorted shape, extra objects, duplicate product, blurry, low quality, watermark, text overlay",
        width: dimensions.width,
        height: dimensions.height,
        num_steps: 20,
        guidance: 7.5,
        strength: 0.55,
      }),
      cache: "no-store",
    });

    if (!providerResponse.ok) {
      const providerError = await providerResponse.text();
      console.error("Cloudflare Workers AI error:", providerResponse.status, providerError.slice(0, 1000));

      let providerCode: number | undefined;
      try {
        const parsed = JSON.parse(providerError) as { errors?: Array<{ code?: number }> };
        providerCode = parsed.errors?.[0]?.code;
      } catch {
        // Keep the generic provider error when Cloudflare does not return JSON.
      }

      let message = "The image model could not complete this request. Please try again in a moment.";
      if (providerCode === 5018 || providerCode === 3041) {
        message = "Your Cloudflare account does not currently have access to this image model. Your API request reached Cloudflare, but this model is restricted for your account. We need to request model access or connect a different image model.";
      } else if (providerCode === 5035) {
        message = "This Cloudflare image model requires a Workers Paid plan. No upgrade has been made. Choose another model or review the plan before proceeding.";
      } else if (providerResponse.status === 401 || providerCode === 10000) {
        message = "Cloudflare could not authenticate the API token. Check that the correct token and Account ID are configured, and that the token has Account > Workers AI > Read permission.";
      } else if (providerResponse.status === 403) {
        message = "Cloudflare denied this request. Check the Cloudflare account's Workers AI access and model availability.";
      }

      return NextResponse.json({ error: message }, { status: 502 });
    }

    const contentType = providerResponse.headers.get("content-type") || "";
    let output: Buffer;

    if (contentType.includes("application/json")) {
      const payload = await providerResponse.json() as {
        success?: boolean;
        errors?: Array<{ message?: string }>;
        result?: string | { image?: string; data?: string };
      };
      if (payload.success === false) {
        throw new Error(payload.errors?.[0]?.message || "The image provider returned an error.");
      }
      const encoded = typeof payload.result === "string"
        ? payload.result
        : payload.result?.image || payload.result?.data;
      if (!encoded) throw new Error("The image provider returned no image data.");
      output = Buffer.from(encoded.replace(/^data:image\/[^;]+;base64,/, ""), "base64");
    } else {
      output = Buffer.from(await providerResponse.arrayBuffer());
    }

    if (!output.length) {
      return NextResponse.json({ error: "The image provider returned an empty image." }, { status: 502 });
    }

    return new NextResponse(new Uint8Array(output), {
      headers: {
        "Content-Type": contentType.startsWith("image/") ? contentType : "image/png",
        "Content-Disposition": 'inline; filename="eizora-generated-product.png"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Product image generation failed:", error);
    return NextResponse.json(
      { error: "We couldn't generate this image. Please check your settings and try again." },
      { status: 500 },
    );
  }
}
