import type { PiiFinding } from '../types/trustlens';

export function detectSensitivePii(text: string): PiiFinding[] {
  if (!text) return [];
  const findings: PiiFinding[] = [];

  const cardMatches = text.match(/\b(?:\d[ -]*?){13,16}\b/g)?.filter((m) => {
    const digits = m.replace(/\D/g, '');
    return digits.length >= 13 && digits.length <= 16;
  });
  if (cardMatches && cardMatches.length > 0) {
    findings.push({
      type: 'card_number',
      label: 'Payment Card Number',
      count: cardMatches.length,
      preview: '****-****-****-' + cardMatches[0].replace(/\D/g, '').slice(-4),
    });
  }

  const aadhaarMatches = text.match(/\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g);
  if (aadhaarMatches && aadhaarMatches.length > 0) {
    findings.push({
      type: 'aadhaar',
      label: '12-Digit Aadhaar-Format Number',
      count: aadhaarMatches.length,
      preview: 'XXXX-XXXX-' + aadhaarMatches[0].replace(/\D/g, '').slice(-4),
    });
  }

  const otpMatches = text.match(/\b(?:otp|one time password|verification code)\s*(?:is|:|-)?\s*(\d{4,8})\b/gi);
  if (otpMatches && otpMatches.length > 0) {
    findings.push({
      type: 'otp',
      label: 'One-Time Passcode (OTP)',
      count: otpMatches.length,
      preview: '[OTP REDACTED]',
    });
  }

  const passwordMatches = text.match(/\b(?:password|passcode|pin|mpin|upi pin)\s*(?:is|:|=)\s*[^\s,;]{3,}/gi);
  if (passwordMatches && passwordMatches.length > 0) {
    findings.push({
      type: 'password_hint',
      label: 'Password or PIN Value',
      count: passwordMatches.length,
      preview: '[SECRET REDACTED]',
    });
  }

  const phoneMatches = text.match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g);
  if (phoneMatches && phoneMatches.length > 0) {
    findings.push({
      type: 'phone',
      label: 'Phone Number',
      count: phoneMatches.length,
      preview: phoneMatches[0].slice(0, 4) + '******',
    });
  }

  const emailMatches = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g);
  if (emailMatches && emailMatches.length > 0) {
    findings.push({
      type: 'email',
      label: 'Email Address',
      count: emailMatches.length,
      preview: emailMatches[0],
    });
  }

  return findings;
}

export function redactSensitivePii(text: string): string {
  let out = text;
  out = out.replace(
    /\b((?:otp|one time password|verification code)\s*(?:is|:|-)?\s*)\d{4,8}\b/gi,
    '$1[REDACTED_OTP]'
  );
  out = out.replace(
    /\b((?:password|passcode|pin|mpin|upi pin)\s*(?:is|:|=)\s*)[^\s,;]{3,}/gi,
    '$1[REDACTED_SECRET]'
  );
  out = out.replace(/\b(?:\d[ -]*?){13,16}\b/g, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 16) {
      return `[REDACTED_CARD_${digits.slice(-4)}]`;
    }
    return match;
  });
  out = out.replace(/\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_AADHAAR]');
  return out;
}
