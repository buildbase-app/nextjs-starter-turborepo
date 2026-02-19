import { AuthApis } from "./auth/auth.service";
import { DomainService } from "./domain";
import { MediaLibraryService } from "./media-library";
import { ShortLinkService } from "./shortlink";

export const API = {
  auth: new AuthApis(),
  domain: new DomainService(),
  mediaLibrary: new MediaLibraryService(),
  shortLink: new ShortLinkService(),
};
