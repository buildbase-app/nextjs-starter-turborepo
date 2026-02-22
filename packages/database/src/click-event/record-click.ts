/**
 * @cms/database - Record Click Event
 */

import { prisma } from "../prisma";
import type { ClickEvent } from "@prisma/client";
import type { RecordClickInput } from "./types";

/**
 * Record a click event for a link
 */
export async function recordClick(data: RecordClickInput): Promise<ClickEvent> {
  return prisma.clickEvent.create({
    data: {
      linkId: data.linkId,
      clickId: data.clickId ?? null,
      workspaceId: data.workspaceId,
      identityHash: data.identityHash,
      country: data.country || "Unknown",
      region: data.region || "Unknown",
      city: data.city || "Unknown",
      device: data.device || "Desktop",
      browser: data.browser || "Unknown",
      os: data.os || "Unknown",
      referer: data.referer || "(direct)",
      refererUrl: data.refererUrl || "(direct)",
      trigger: data.trigger || "link",
      variantUrl: data.variantUrl || null,
      isBot: data.isBot || false,
      continent: data.continent || null,
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      browserVersion: data.browserVersion || null,
      osVersion: data.osVersion || null,
      deviceVendor: data.deviceVendor || null,
      deviceModel: data.deviceModel || null,
      vercelRegion: data.vercelRegion || null,
    },
  });
}
