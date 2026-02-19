import { AuthApis } from "./auth/auth.service";
import { DomainService } from "./domain";
import { MediaLibraryService } from "./media-library";
import { ShortLinkService } from "./shortlink";
import { WebhookService } from "./webhook";
import { UtmTemplateService } from "./utm-template";
import { CustomerService } from "./customer";

export const API = {
  auth: new AuthApis(),
  domain: new DomainService(),
  mediaLibrary: new MediaLibraryService(),
  shortLink: new ShortLinkService(),
  webhook: new WebhookService(),
  utmTemplate: new UtmTemplateService(),
  customer: new CustomerService(),
};
