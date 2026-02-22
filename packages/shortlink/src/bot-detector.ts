/**
 * Known bot user-agent patterns
 * Based on common crawlers, bots, and automated tools
 */
const BOT_PATTERNS = [
  /bot/i,
  /crawl/i,
  /spider/i,
  /slurp/i,
  /mediapartners/i,
  /facebookexternalhit/i,
  /LinkedInBot/i,
  /Twitterbot/i,
  /WhatsApp/i,
  /TelegramBot/i,
  /Discordbot/i,
  /Slackbot/i,
  /Google-Read-Aloud/i,
  /Googlebot/i,
  /bingbot/i,
  /YandexBot/i,
  /DuckDuckBot/i,
  /Baiduspider/i,
  /Sogou/i,
  /Exabot/i,
  /ia_archiver/i,
  /AhrefsBot/i,
  /SemrushBot/i,
  /MJ12bot/i,
  /DotBot/i,
  /PetalBot/i,
  /Applebot/i,
  /Dataprovider/i,
  /Apache-HttpClient/i,
  /Go-http-client/i,
  /python-requests/i,
  /axios/i,
  /node-fetch/i,
  /HeadlessChrome/i,
  /PhantomJS/i,
  /wget/i,
  /curl/i,
  /Java\//i,
  /Postman/i,
];

/**
 * Detect if a user-agent string belongs to a bot
 * @param userAgent - The user-agent string to check
 * @returns true if the user-agent is a bot
 */
export function detectBot(userAgent: string): boolean {
  if (!userAgent) return true; // No UA = assume bot

  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
}
