import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';

function isPrivateIpv4(clean: string): boolean {
  const parts = clean.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmarking
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // 224.0.0.0/4 multicast & 240.0.0.0/4 reserved
  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return true;
  const clean = ip.toLowerCase().trim().replace(/^\[|\]$/g, '');
  if (!clean || clean === 'localhost') return true;

  if (net.isIPv4(clean)) {
    return isPrivateIpv4(clean);
  }

  if (net.isIPv6(clean)) {
    // Handle IPv4-mapped IPv6 dotted form (e.g. ::ffff:127.0.0.1)
    if (clean.startsWith('::ffff:')) {
      const mapped = clean.slice('::ffff:'.length);
      if (net.isIPv4(mapped)) {
        return isPrivateIpv4(mapped);
      }
      // Handle hex form (e.g. ::ffff:7f00:0001)
      const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (hexMatch) {
        const hi = parseInt(hexMatch[1], 16);
        const lo = parseInt(hexMatch[2], 16);
        const reconstructed = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateIpv4(reconstructed);
      }
      return true;
    }

    if (
      clean === '::' ||
      clean === '::1' ||
      clean === '0:0:0:0:0:0:0:1' ||
      clean === '0:0:0:0:0:0:0:0' ||
      clean.startsWith('fc') ||
      clean.startsWith('fd') ||
      /^fe[89ab]/.test(clean) || // fe80::/10 link-local
      clean.startsWith('ff') || // ff00::/8 multicast
      clean.startsWith('2001:db8:') // documentation
    ) {
      return true;
    }
    return false;
  }

  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata',
  'metadata.google.internal',
  'instance-data',
]);

export function isSafePublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().trim().replace(/\.+$/, '');
  if (!host || host.length > 253) return false;
  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host.endsWith('.localdomain') ||
    host.endsWith('.arpa')
  ) {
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

  let targetIp = resolvedIp;
  if (!targetIp) {
    try {
      const lookup = await withTimeout(dns.lookup(hostname, { all: true }), 3000);
      const safe = lookup.find((entry) => !isPrivateOrReservedIp(entry.address));
      if (!safe) {
        return {
          checked: false,
          valid: false,
          error: 'Blocked or unresolved public IP for TLS inspection.',
        };
      }
      targetIp = safe.address;
    } catch {
      return {
        checked: false,
        valid: false,
        error: 'Unable to resolve safe public IP for TLS inspection.',
      };
    }
  }

  if (isPrivateOrReservedIp(targetIp)) {
    return {
      checked: false,
      valid: false,
      error: 'Blocked connection to reserved IP address.',
    };
  }

  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: targetIp,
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
