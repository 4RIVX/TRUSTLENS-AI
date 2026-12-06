import type { EmailAuthStatus, EmailForensicsInfo } from '../types/trustlens';

function extractEmailAddress(headerValue?: string): string | undefined {
  if (!headerValue) return undefined;
  const bracketMatch = headerValue.match(/<([^>]+@[^>]+)>/);
  if (bracketMatch?.[1]) return bracketMatch[1].trim().toLowerCase();
  const bareMatch = headerValue.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  return bareMatch?.[0]?.toLowerCase();
}

function extractDisplayName(headerValue?: string): string | undefined {
  if (!headerValue) return undefined;
  const idx = headerValue.indexOf('<');
  if (idx > 0) {
    return headerValue.slice(0, idx).replace(/["']/g, '').trim() || undefined;
  }
  return undefined;
}

function extractDomain(email?: string): string | undefined {
  if (!email) return undefined;
  const parts = email.split('@');
  return parts[1]?.toLowerCase();
}

function parseAuthResult(raw: string, mechanism: 'spf' | 'dkim' | 'dmarc'): EmailAuthStatus {
  const regex = new RegExp(`${mechanism}\\s*=\\s*(pass|fail|softfail|neutral|none|temperror|permerror)`, 'i');
  const match = raw.match(regex);
  if (!match?.[1]) return 'unknown';
  const val = match[1].toLowerCase();
  if (val === 'pass' || val === 'fail' || val === 'softfail' || val === 'neutral' || val === 'none') {
    return val;
  }
  return 'unknown';
}

export function parseRawEmailContent(rawEmail: string): EmailForensicsInfo {
  const lines = rawEmail.replace(/\r\n/g, '\n').split('\n');
  const unfoldedHeaders: string[] = [];

  for (const line of lines) {
    if (line.trim() === '') break; // end of headers
    if (/^\s+/.test(line) && unfoldedHeaders.length > 0) {
      unfoldedHeaders[unfoldedHeaders.length - 1] += ' ' + line.trim();
    } else {
      unfoldedHeaders.push(line);
    }
  }

  let fromRaw: string | undefined;
  let replyToRaw: string | undefined;
  let returnPathRaw: string | undefined;
  let subject: string | undefined;
  const authResults: string[] = [];
  const receivedHops: string[] = [];
  let receivedSpfLine = '';

  for (const header of unfoldedHeaders) {
    const colonIdx = header.indexOf(':');
    if (colonIdx === -1) continue;
    const key = header.slice(0, colonIdx).trim().toLowerCase();
    const value = header.slice(colonIdx + 1).trim();

    if (key === 'from' && !fromRaw) fromRaw = value;
    else if (key === 'reply-to' && !replyToRaw) replyToRaw = value;
    else if (key === 'return-path' && !returnPathRaw) returnPathRaw = value;
    else if (key === 'subject' && !subject) subject = value;
    else if (key === 'authentication-results') authResults.push(value);
    else if (key === 'received-spf') receivedSpfLine += ' ' + value;
    else if (key === 'received') receivedHops.push(value);
  }

  const from = extractEmailAddress(fromRaw);
  const displayName = extractDisplayName(fromRaw);
  const replyTo = extractEmailAddress(replyToRaw);
  const returnPath = extractEmailAddress(returnPathRaw);

  const fromDomain = extractDomain(from);
  const replyToDomain = extractDomain(replyTo);
  const returnPathDomain = extractDomain(returnPath);

  const combinedAuth = authResults.join(' ; ');
  let spf = parseAuthResult(combinedAuth, 'spf');
  if (spf === 'unknown' && receivedSpfLine) {
    const spfMatch = receivedSpfLine.match(/\b(pass|fail|softfail|neutral|none)\b/i);
    if (spfMatch?.[1]) spf = spfMatch[1].toLowerCase() as EmailAuthStatus;
  }
  const dkim = parseAuthResult(combinedAuth, 'dkim');
  const dmarc = parseAuthResult(combinedAuth, 'dmarc');

  const mismatchDetails: string[] = [];
  if (fromDomain && replyToDomain && fromDomain !== replyToDomain) {
    mismatchDetails.push(
      `From domain (${fromDomain}) differs from Reply-To domain (${replyToDomain}).`
    );
  }
  if (fromDomain && returnPathDomain && !returnPathDomain.endsWith(fromDomain) && !fromDomain.endsWith(returnPathDomain)) {
    mismatchDetails.push(
      `From domain (${fromDomain}) does not align with Return-Path domain (${returnPathDomain}).`
    );
  }
  if (displayName && fromDomain) {
    const dnLower = displayName.toLowerCase();
    const brandHints = ['hdfc', 'sbi', 'icici', 'paytm', 'amazon', 'paypal', 'microsoft', 'google', 'apple', 'rbi'];
    for (const hint of brandHints) {
      if (dnLower.includes(hint) && !fromDomain.includes(hint)) {
        mismatchDetails.push(
          `Display name "${displayName}" references "${hint}", but sender domain is "${fromDomain}".`
        );
      }
    }
  }

  // Extract attachment filenames mentioned in MIME headers
  const attachmentNames: string[] = [];
  const filenameMatches = rawEmail.matchAll(/filename=["']?([^"';\n\r]+)["']?/gi);
  for (const m of filenameMatches) {
    if (m[1]) attachmentNames.push(m[1].trim());
  }

  return {
    from,
    fromDomain,
    displayName,
    replyTo,
    replyToDomain,
    returnPath,
    returnPathDomain,
    subject,
    spf,
    dkim,
    dmarc,
    authenticationResultsRaw: combinedAuth || undefined,
    domainMismatch: mismatchDetails.length > 0,
    mismatchDetails,
    receivedHops,
    attachmentNames: Array.from(new Set(attachmentNames)),
    headerSource: 'header_parsed',
    dnsCheckPerformed: false,
  };
}
