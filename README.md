# Eizora Product Studio

An AI-powered e-commerce product photography and creative workspace by **Eizora Labs**.

> Make every product stand out.

## Product direction

Eizora Product Studio helps brands turn ordinary product photographs into polished, commerce-ready visuals while preserving the identity of the original product.

### Planned capabilities

- Product photo upload and preview
- AI product photography and scene generation
- Lifestyle and model imagery
- Background removal and replacement
- Promotional banners and listing graphics
- Guided creative tools and prompt-based editing
- Multiple output dimensions and aspect ratios
- Local creation history and downloads

## Principles

- **Product fidelity first:** preserve the product's shape, color, branding, proportions and details.
- **Free-first development:** no paid APIs or services without an explicit decision.
- **Privacy-conscious:** no mandatory account for the initial experience; local history where practical.
- **Provider-independent:** keep AI integrations replaceable rather than coupling the product to one provider.

## Tech stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Lucide icons
- IndexedDB for local creation history (planned)

## Image generation setup

The first image-to-image provider is Cloudflare Workers AI using the Stable Diffusion v1.5 img2img model. The app sends the selected source image and creative settings to a server-side Next.js route; API credentials are never exposed to the browser.

1. Create or use a Cloudflare account on the Free plan.
2. Reuse your existing Workers AI API token with **Account → Workers AI → Read** permission. Cloudflare's model-run endpoint accepts Workers AI Read; do not add Edit/Write permission just for this integration.
3. Add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` to your local `.env.local` and Vercel project's Environment Variables.
4. Redeploy the app.

The Cloudflare Free plan currently includes a daily Workers AI allocation. Usage beyond the free allocation requires a paid Workers plan, so keep the account on the Free plan for this initial test. Daily limits can stop generation until they reset. See [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and [the img2img model documentation](https://developers.cloudflare.com/workers-ai/models/stable-diffusion-v1-5-img2img/).

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Status

Early MVP foundation. The initial dashboard is in place; upload, editing workflows, local history and AI provider integration are being developed incrementally.

Built by **Eizora Labs** — We build. We improve. We grow.
