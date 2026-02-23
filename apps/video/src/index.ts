/**
 * @cms/video — Remotion entry point
 *
 * This file is the entry point for the Remotion CLI.
 * All compositions are registered in Root.tsx.
 *
 * Usage:
 *   npm run dev      → Open Remotion Studio (preview)
 *   npm run render   → Render Demo to out/demo.mp4
 */
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";

registerRoot(RemotionRoot);
