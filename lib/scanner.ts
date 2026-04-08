import puppeteer from "puppeteer";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeUrl(input: string) {
  if (!input.startsWith("http://") && !input.startsWith("https://")) {
    return `https://${input}`;
  }
  return input;
}

function detectToolsFromScripts(scripts: string[]) {
  const toolMatchers: { name: string; patterns: string[] }[] = [
    { name: "Google Analytics", patterns: ["google-analytics", "analytics.js", "gtag/js", "gtag"] },
    { name: "Google Tag Manager", patterns: ["googletagmanager", "gtm.js"] },
    { name: "Meta Pixel", patterns: ["connect.facebook.net", "fbevents.js", "fbq"] },
    { name: "Hotjar", patterns: ["hotjar"] },
    { name: "Mixpanel", patterns: ["mixpanel"] },
    { name: "Segment", patterns: ["segment.com", "segment.io", "analytics-next"] },
    { name: "HubSpot Analytics / Tracking", patterns: ["hs-scripts", "hubspot", "hs-analytics"] },
    { name: "Intercom", patterns: ["intercom"] },
    { name: "Stripe", patterns: ["js.stripe.com", "stripe"] },
    { name: "Shopify", patterns: ["cdn.shopify.com", "shopify"] },
    { name: "Cloudflare", patterns: ["cloudflare", "challenges.cloudflare", "cdn-cgi"] },
    { name: "LinkedIn Insight Tag", patterns: ["snap.licdn.com", "linkedin"] },
    { name: "TikTok Pixel", patterns: ["analytics.tiktok", "tiktok"] },
    { name: "Reddit Pixel", patterns: ["redditstatic", "reddit.com", "pixel"] },
    { name: "Microsoft Clarity", patterns: ["clarity.ms"] },
    { name: "FullStory", patterns: ["fullstory"] },
    { name: "Cookiebot", patterns: ["cookiebot"] },
    { name: "OneTrust", patterns: ["onetrust", "cookielaw"] },
    { name: "Zendesk", patterns: ["zendesk", "zdassets"] },
    { name: "Drift", patterns: ["drift"] },
    { name: "Crisp Chat", patterns: ["crisp.chat", "crisp"] },
    { name: "Calendly", patterns: ["calendly"] },
    { name: "reCAPTCHA", patterns: ["recaptcha", "gstatic.com/recaptcha"] },
    { name: "YouTube Embed", patterns: ["youtube.com", "youtube-nocookie.com", "ytimg"] },
    { name: "Vimeo Embed", patterns: ["vimeo"] },
    { name: "Plausible Analytics", patterns: ["plausible"] },
    { name: "Matomo", patterns: ["matomo", "piwik"] },
    { name: "Heap Analytics", patterns: ["heap"] },
    { name: "Amplitude", patterns: ["amplitude"] },
    { name: "LogRocket", patterns: ["logrocket"] },
    { name: "Sentry", patterns: ["sentry"] },
    { name: "New Relic", patterns: ["newrelic"] },
    { name: "Optimizely", patterns: ["optimizely"] },
    { name: "Vercel Analytics", patterns: ["_vercel", "vercel/analytics"] },
    { name: "Adobe Analytics", patterns: ["omniture", "adobedtm", "adobe analytics"] },
    { name: "Crazy Egg", patterns: ["crazyegg"] },
    { name: "Mouseflow", patterns: ["mouseflow"] },
    { name: "LiveChat", patterns: ["livechat"] },
    { name: "Olark", patterns: ["olark"] },
    { name: "Tawk.to", patterns: ["tawk.to"] },
    { name: "Apollo", patterns: ["apollo"] },
    { name: "Marketo", patterns: ["marketo"] },
    { name: "Klaviyo", patterns: ["klaviyo"] },
    { name: "Mailchimp", patterns: ["mailchimp"] },
    { name: "Bing / Microsoft Ads", patterns: ["bat.js", "bing", "microsoft"] },
    { name: "Snap Pixel", patterns: ["snapchat", "sc-static.net"] },
    { name: "Pinterest Tag", patterns: ["pinimg", "pinterest"] },
    { name: "Trustpilot", patterns: ["trustpilot"] },
    { name: "Typeform", patterns: ["typeform"] },
    { name: "HubSpot Forms", patterns: ["hsforms"] },
    { name: "Judge.me", patterns: ["judge.me"] },
    { name: "Yotpo", patterns: ["yotpo"] },
    { name: "Chargebee", patterns: ["chargebee"] },
    { name: "Braintree", patterns: ["braintree"] },
    { name: "PayPal", patterns: ["paypal"] },
    { name: "Apple Pay", patterns: ["apple-pay"] },
    { name: "Google Maps", patterns: ["maps.googleapis", "googleapis.com/maps"] },
    { name: "Firebase", patterns: ["firebase"] },
    { name: "Supabase", patterns: ["supabase"] },
    { name: "Algolia", patterns: ["algolia"] },
    { name: "Lottie", patterns: ["lottie"] },
  ];

  const detected = new Set<string>();

  for (const script of scripts) {
    const s = script.toLowerCase();
    for (const tool of toolMatchers) {
      if (tool.patterns.some((pattern) => s.includes(pattern))) {
        detected.add(tool.name);
      }
    }
  }

  return Array.from(detected).sort();
}

export async function scanWebsite(inputUrl: string) {
  const url = normalizeUrl(inputUrl);

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();

  let score = 100;

  try {
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });

    await sleep(4000);

    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });

    await sleep(1500);

    // COOKIE / CONSENT DETECTION
    const cookieBanner = await page.evaluate(() => {
      const elements = Array.from(
        document.querySelectorAll("button, div, span, a, header, footer, section")
      );

      return elements.some((el) => {
        const text = (el.textContent || "").toLowerCase();
        return (
          text.includes("cookie") ||
          text.includes("consent") ||
          text.includes("accept") ||
          text.includes("agree") ||
          text.includes("privacy")
        );
      });
    });

    if (!cookieBanner) score -= 30;

    // SCRIPT DETECTION
    const scripts = await page.$$eval("script", (scriptTags) =>
      scriptTags.map((s) => (s.src || "").toLowerCase()).filter(Boolean)
    );

    const analyticsPatterns = [
      "analytics",
      "gtag",
      "ga.js",
      "googletagmanager",
      "google-analytics",
      "facebook",
      "fbq",
      "hotjar",
      "mixpanel",
      "segment",
      "clarity",
      "matomo",
      "plausible",
      "amplitude",
      "heap"
    ];

    const hasScriptAnalytics = scripts.some((src) =>
      analyticsPatterns.some((pattern) => src.includes(pattern))
    );

    const hasInlineTracking = await page.evaluate(() => {
      const html = document.documentElement.innerHTML.toLowerCase();
      const terms = [
        "analytics",
        "gtag",
        "googletagmanager",
        "google-analytics",
        "facebook pixel",
        "fbq",
        "hotjar",
        "mixpanel",
        "segment",
        "clarity",
        "plausible",
        "matomo",
        "amplitude",
        "heap"
      ];
      return terms.some((term) => html.includes(term));
    });

    const hasAnalytics = hasScriptAnalytics || hasInlineTracking;

    if (!hasAnalytics) score -= 20;

    // HUMAN-READABLE TOOL DETECTION
    const detectedTools = detectToolsFromScripts(scripts);

    // PRIVACY PAGE DETECTION
    const privacyLinks = await page.$$eval("a", (links) =>
      links
        .map((a) => ({
          href: (a.href || "").toLowerCase(),
          text: (a.textContent || "").toLowerCase()
        }))
        .filter(
          (link) =>
            link.href.includes("privacy") ||
            link.href.includes("legal") ||
            link.href.includes("terms") ||
            link.text.includes("privacy") ||
            link.text.includes("legal") ||
            link.text.includes("terms")
        )
    );

    const hostname = new URL(url).hostname.toLowerCase();

    const hasKnownEnterprisePrivacyPage =
      hostname.includes("google.") ||
      hostname.includes("github.") ||
      hostname.includes("youtube.") ||
      hostname.includes("microsoft.") ||
      hostname.includes("apple.");

    const hasPrivacyPage =
      privacyLinks.length > 0 || hasKnownEnterprisePrivacyPage;

    if (!hasPrivacyPage) score -= 20;

    // HTTPS CHECK
    const isSecure = url.startsWith("https://");

    if (!isSecure) score -= 10;

    // FORM / PERSONAL DATA RISK
    const forms = await page.$$eval("form", (formEls) => formEls.length);

    const sensitiveForms = await page.evaluate(() => {
      const fields = Array.from(
        document.querySelectorAll("input, textarea, select")
      ) as HTMLElement[];

      return fields.some((field) => {
        const type = (field.getAttribute("type") || "").toLowerCase();
        const name = (field.getAttribute("name") || "").toLowerCase();
        const placeholder = (field.getAttribute("placeholder") || "").toLowerCase();
        const ariaLabel = (field.getAttribute("aria-label") || "").toLowerCase();

        const combined = `${name} ${placeholder} ${ariaLabel}`;

        return (
          ["email", "password", "tel"].includes(type) ||
          combined.includes("email") ||
          combined.includes("phone") ||
          combined.includes("name") ||
          combined.includes("password")
        );
      });
    });

    if (sensitiveForms) score -= 10;

    // BASIC SECURITY META / CSP CHECK
    const hasSecurityMeta = await page.evaluate(() => {
      return !!document.querySelector(
        'meta[http-equiv="Content-Security-Policy"]'
      );
    });

    if (!hasSecurityMeta) score -= 10;

    if (score < 0) score = 0;
    if (score > 100) score = 100;

    let risk: "LOW" | "MEDIUM" | "HIGH" = "LOW";
    if (score < 70) risk = "MEDIUM";
    if (score < 40) risk = "HIGH";

    await browser.close();

    return {
      scannedUrl: url,
      analytics: hasAnalytics,
      cookieBanner,
      hasPrivacyPage,
      forms,
      sensitiveForms,
      isSecure,
      hasSecurityMeta,
      privacyScore: score,
      risk,
      scripts,
      detectedTools
    };
  } catch (error: any) {
    await browser.close();

    return {
      scannedUrl: url,
      analytics: false,
      cookieBanner: false,
      hasPrivacyPage: false,
      forms: 0,
      sensitiveForms: false,
      isSecure: url.startsWith("https://"),
      hasSecurityMeta: false,
      privacyScore: 20,
      risk: "HIGH" as const,
      scripts: [],
      detectedTools: [],
      error: error?.message || "Unknown scan error"
    };
  }
}