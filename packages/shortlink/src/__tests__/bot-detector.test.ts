import { describe, it, expect } from "vitest";
import { detectBot } from "../bot-detector";

const KNOWN_BOTS = [
  "Googlebot/2.1 (+http://www.google.com/bot.html)",
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "Twitterbot/1.0",
  "facebookexternalhit/1.1",
  "LinkedInBot/1.0",
  "WhatsApp/2.23.1",
  "TelegramBot (like TwitterBot)",
  "Discordbot/2.0",
  "Slackbot-LinkExpanding 1.0",
  "AhrefsBot/7.0",
  "SemrushBot/7~bl",
  "python-requests/2.28.0",
  "axios/1.4.0",
  "Go-http-client/1.1",
  "curl/7.88.1",
  "wget/1.21",
  "HeadlessChrome/120.0",
  "Postman/10.0",
  "Java/17.0.1",
];

const REAL_BROWSERS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/121.0",
];

describe("detectBot", () => {
  it("returns true for empty user-agent (no UA = assume bot)", () => {
    expect(detectBot("")).toBe(true);
  });

  describe("known bot user-agents", () => {
    it.each(KNOWN_BOTS)("flags as bot: %s", (ua) => {
      expect(detectBot(ua)).toBe(true);
    });
  });

  describe("real browser user-agents", () => {
    it.each(REAL_BROWSERS)("does not flag as bot: %s", (ua) => {
      expect(detectBot(ua)).toBe(false);
    });
  });

  it("is case-insensitive for bot patterns", () => {
    expect(detectBot("GoogleBOT/2.1")).toBe(true);
    expect(detectBot("CURL/7.88")).toBe(true);
  });

  it("detects generic 'bot' substring", () => {
    expect(detectBot("SomeRandomBot/1.0")).toBe(true);
  });

  it("detects crawler pattern", () => {
    expect(detectBot("MyCrawler/1.0 (compatible)")).toBe(true);
  });

  it("detects spider pattern", () => {
    expect(detectBot("WebSpider/2.0")).toBe(true);
  });
});
