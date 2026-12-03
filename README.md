# Eizora Product Studio

An AI-powered e-commerce product photography workspace by **Eizora Labs**.

> Make every product stand out.

## Current workflow

- Upload a JPG, PNG or WEBP product image.
- Keep the original background, or create a clean white, light-grey or transparent cutout export locally in your browser.
- Generate a contextual background with Cloudflare Workers AI FLUX.1 Schnell.
- Composite the original product pixels over the selected background in the browser.
- Export a 1:1, 2:3, 3:4, 4:5 or 16:9 PNG.

The original product photo is not sent to Cloudflare. Only the scene prompt and creative settings are sent to the server-side generation route. The background-removal method is edge-colour based, so it works best with evenly lit, plain backgrounds. Complex backgrounds, fine hair/fur, transparent materials and product colours close to the background may need manual refinement.

## Product principles

- **Product fidelity first:** keep the uploaded product pixels rather than asking a generative model to redraw the product.
- **Free-first:** use Cloudflare Workers AI's FLUX.1 Schnell model; Cloudflare usage limits and account pricing/allocation apply.
- **No silent paid dependencies:** paid image APIs or services require an explicit decision.
- **Privacy-conscious:** the uploaded product image is processed locally in the browser and is not forwarded to the image model.
- **Provider-independent:** keep the generation integration replaceable.

## Tech stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Lucide icons

## Image generation setup

1. Configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in local `.env.local` and Vercel Environment Variables.
2. The API token needs **Account → Workers AI → Read** permission.
3. Deploy the application.

The server calls Cloudflare's `@cf/black-forest-labs/flux-1-schnell` model with a text prompt to generate an empty background plate. FLUX.1 Schnell accepts a prompt and a step count; the selected output ratio is applied during local composition. See [Cloudflare's FLUX.1 Schnell model documentation](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) and [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Built by **Eizora Labs** — We build. We improve. We grow.
