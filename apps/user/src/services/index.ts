import { AuthApis } from "./auth/auth.service";
import { MediaLibraryService } from "./media-library";
import { ShortLinkService } from "./shortlink";

export const API = {
  auth: new AuthApis(),
  mediaLibrary: new MediaLibraryService(),
  shortLink: new ShortLinkService(),
};
