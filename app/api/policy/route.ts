import { NextResponse } from "next/server";
import { scanWebsite } from "@/lib/scanner";

function normalizeUrl(input: string) {
  if (!input.startsWith("http")) return `https://${input}`;
  return input;
}

export async function POST(req: Request) {
  try {
    const { url, isPro } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "No URL provided" }, { status: 400 });
    }

    if (!isPro) {
      return NextResponse.json(
        { error: "Policy generation is a Pro feature." },
        { status: 403 }
      );
    }

    const finalUrl = normalizeUrl(url);
    const scan = await scanWebsite(finalUrl);

    const policy = `
PRIVACY POLICY
for ${finalUrl}

Effective Date: ${new Date().toLocaleDateString()}

----------------------------------------

1. INFORMATION WE COLLECT

${
  scan.sensitiveForms
    ? "- This website may collect personal data such as names, email addresses, phone numbers, passwords, or other submitted information through forms."
    : "- No strong indicators of personal data collection forms were detected during automated scanning."
}

- Technical data such as browser type, device information, and usage patterns may also be collected.

----------------------------------------

2. HOW DATA IS USED

- To provide and maintain website functionality  
- To improve user experience  
- To analyze usage and performance  

----------------------------------------

3. ANALYTICS & TRACKING

${
  scan.analytics
    ? "- This website appears to use analytics or tracking technologies (e.g., Google Analytics, tracking scripts, or similar tools)."
    : "- No obvious analytics or tracking technologies were detected."
}

----------------------------------------

4. COOKIES & CONSENT

${
  scan.cookieBanner
    ? "- A cookie consent or privacy notice appears to be present."
    : "- No cookie consent banner was detected. If cookies or tracking are used, adding a consent mechanism is recommended."
}

----------------------------------------

5. PRIVACY POLICY AVAILABILITY

${
  scan.hasPrivacyPage
    ? "- A privacy or legal policy page appears to exist on this website."
    : "- No visible privacy policy or legal page was detected. It is recommended to provide one."
}

----------------------------------------

6. DATA SECURITY

${
  scan.isSecure
    ? "- This website uses HTTPS, which helps secure data in transit."
    : "- This website may not use HTTPS. Sensitive data should not be transmitted without encryption."
}

${
  scan.hasSecurityMeta
    ? "- Basic browser security protections (such as Content Security Policy) appear to be present."
    : "- No Content Security Policy or similar browser security protections were detected."
}

----------------------------------------

7. USER RIGHTS

Users may have rights to:
- Access their personal data  
- Request correction or deletion  
- Withdraw consent  
- Request data portability  

----------------------------------------

8. THIRD-PARTY SERVICES

This website may use third-party services such as:
- Analytics providers  
- Hosting services  
- Payment processors  

These services may process user data according to their own privacy policies.

----------------------------------------

9. PRIVACY SCORE

Compliance Score: ${scan.privacyScore}/100  
Risk Level: ${scan.risk}

----------------------------------------

10. DISCLAIMER

This privacy policy was automatically generated based on technical scan signals.  
It does not constitute legal advice.  

Website owners should review and customize this policy with a qualified legal professional before use.

----------------------------------------
`;

    return NextResponse.json({ policy });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Policy generation failed" },
      { status: 500 }
    );
  }
}