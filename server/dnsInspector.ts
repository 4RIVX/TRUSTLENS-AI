import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';

export function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return true;
  const clean = ip.toLowerCase().trim();
  if (
    clean === 'localhost' ||
    clean === '::1' ||
    clean === '0.0.0.0' ||
    clean.startsWith('127.') ||
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('169.254.') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('fe80:')
  ) {
    return true;
  }
  if (clean.startsWith('172.')) {
    const second = Number(clean.split('.')[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function isSafePublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  if (!host || host.length > 253) return false;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return false;
  }
  if (net.isIP(host)) {
    return !isPrivateOrReservedIp(host);
  }
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
    host
  );
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Lookup timeout')), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export interface DnsInspectionResult {
  checked: boolean;
  aRecords: string[];
  mxRecords: string[];
  txtRecords: string[];
  spfPresent: boolean;
  dmarcPresent: boolean;
  error?: string;
}

export async function inspectDomainDns(
  hostname: string,
  rootDomain?: string
): Promise<DnsInspectionResult> {
  if (!isSafePublicHostname(hostname) || net.isIP(hostname)) {
    return {
      checked: false,
      aRecords: [],
      mxRecords: [],
      txtRecords: [],
      spfPresent: false,
      dmarcPresent: false,
      error: 'Skipped DNS lookup for non-public or IP-literal host.',
    };
  }

  try {
    const [aRes, mxRes, txtRes, dmarcRes] = await Promise.allSettled([
      withTimeout(dns.resolve4(hostname), 3000),
      withTimeout(dns.resolveMx(hostname), 3000),
      withTimeout(dns.resolveTxt(hostname), 3000),
      withTimeout(dns.resolveTxt(`_dmarc.${rootDomain || hostname}`), 3000),
    ]);

    const aRecords =
      aRes.status === 'fulfilled'
        ? aRes.value.filter((ip) => !isPrivateOrReservedIp(ip))
        : [];
    const mxRecords =
      mxRes.status === 'fulfilled'
        ? mxRes.value.map((m) => `${m.exchange} (pri ${m.priority})`)
        : [];
    const txtRecords =
      txtRes.status === 'fulfilled'
        ? txtRes.value.map((chunks) => chunks.join('')).slice(0, 8)
        : [];
    const spfPresent = txtRecords.some((t) =>
      t.toLowerCase().includes('v=spf1')
    );
    const dmarcRecords =
      dmarcRes.status === 'fulfilled'
        ? dmarcRes.value.map((chunks) => chunks.join(''))
        : [];
    const dmarcPresent = dmarcRecords.some((t) =>
      t.toLowerCase().includes('v=dmarc1')
    );

    return {
      checked: true,
      aRecords,
      mxRecords,
      txtRecords,
      spfPresent,
      dmarcPresent,
    };
  } catch (err) {
    return {
      checked: true,
      aRecords: [],
      mxRecords: [],
      txtRecords: [],
      spfPresent: false,
      dmarcPresent: false,
      error: err instanceof Error ? err.message : 'DNS lookup failed',
    };
  }
}

export interface TlsInspectionResult {
  checked: boolean;
  valid: boolean;
  issuer?: string;
  subject?: string;
  validFrom?: string;
  validTo?: string;
  protocol?: string;
  error?: string;
}

export async function inspectTlsCertificate(
  hostname: string,
  resolvedIp?: string
): Promise<TlsInspectionResult> {
  if (!isSafePublicHostname(hostname) || net.isIP(hostname)) {
    return {
      checked: false,
      valid: false,
      error: 'TLS inspection skipped for non-public or IP host.',
    };
  }
  if (resolvedIp && isPrivateOrReservedIp(resolvedIp)) {
    return {
      checked: false,
      valid: false,
      error: 'Blocked connection to reserved IP address.',
    };
  }

  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: resolvedIp || hostname,
        port: 443,
        servername: hostname,
        rejectUnauthorized: false,
        timeout: 3000,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const protocol = socket.getProtocol() ?? undefined;
          const valid = socket.authorized;
          socket.end();
          const issuerRaw =
            typeof cert?.issuer?.O === 'string'
              ? cert.issuer.O
              : Array.isArray(cert?.issuer?.O)
                ? cert.issuer.O[0]
                : Array.isArray(cert?.issuer?.CN)
                  ? cert.issuer.CN[0]
                  : cert?.issuer?.CN;
          const subjectRaw = Array.isArray(cert?.subject?.CN)
            ? cert.subject.CN[0]
            : cert?.subject?.CN;
          resolve({
            checked: true,
            valid,
            issuer: issuerRaw,
            subject: subjectRaw,
            validFrom: cert?.valid_from,
            validTo: cert?.valid_to,
            protocol,
            error: valid ? undefined : socket.authorizationError?.toString(),
          });
        } catch (err) {
          socket.destroy();
          resolve({
            checked: true,
            valid: false,
            error: err instanceof Error ? err.message : 'Certificate read error',
          });
        }
      }
    );

    socket.setTimeout(3000, () => {
      socket.destroy();
      resolve({
        checked: true,
        valid: false,
        error: 'TLS handshake timed out',
      });
    });

    socket.on('error', (err) => {
      socket.destroy();
      resolve({
        checked: true,
        valid: false,
        error: err.message,
      });
    });
  });
}
