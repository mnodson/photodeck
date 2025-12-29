import { CLOUDFLARE_API_BASE, FALLBACK_ORIGIN, SAAS_DOMAIN, FIREBASE_HOSTING_IP } from './config';

/**
 * Cloudflare custom hostname status
 */
export type CloudflareHostnameStatus =
  | 'pending'
  | 'active'
  | 'moved'
  | 'deleted'
  | 'pending_deletion';

/**
 * Cloudflare SSL status
 */
export type CloudflareSslStatus =
  | 'initializing'
  | 'pending_validation'
  | 'pending_issuance'
  | 'pending_deployment'
  | 'active'
  | 'expired'
  | 'deleted';

/**
 * Cloudflare custom hostname response
 */
export interface CloudflareCustomHostname {
  id: string;
  hostname: string;
  status: CloudflareHostnameStatus;
  ssl: {
    status: CloudflareSslStatus;
    validation_records?: Array<{
      txt_name: string;
      txt_value: string;
    }>;
    certificate_authority?: string;
  };
  ownership_verification?: {
    type: string;
    name: string;
    value: string;
  };
  ownership_verification_http?: {
    http_url: string;
    http_body: string;
  };
  created_at: string;
  custom_origin_server?: string;
}

/**
 * Cloudflare DNS record types
 */
export type CloudflareDnsRecordType = 'A' | 'AAAA' | 'CNAME' | 'TXT' | 'MX' | 'NS';

/**
 * Cloudflare DNS record
 */
export interface CloudflareDnsRecord {
  id: string;
  type: CloudflareDnsRecordType;
  name: string;
  content: string;
  proxied: boolean;
  ttl: number;
  created_on: string;
  modified_on: string;
}

/**
 * Cloudflare API response wrapper
 */
interface CloudflareResponse<T> {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: string[];
  result: T;
  result_info?: {
    page: number;
    per_page: number;
    total_count: number;
    total_pages: number;
  };
}

/**
 * Service for interacting with Cloudflare for SaaS API
 */
export class CloudflareService {
  constructor(
    private apiToken: string,
    private zoneId: string
  ) {}

  /**
   * Add a custom hostname to Cloudflare for SaaS
   */
  async addCustomHostname(
    hostname: string
  ): Promise<CloudflareCustomHostname> {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/custom_hostnames`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hostname,
          ssl: {
            method: 'http',
            type: 'dv',
            settings: {
              min_tls_version: '1.2',
            },
          },
          custom_origin_server: FALLBACK_ORIGIN,
        }),
      }
    );

    const data: CloudflareResponse<CloudflareCustomHostname> =
      await response.json();

    if (!data.success) {
      const errorMessage = data.errors
        .map((e) => e.message)
        .join(', ');
      throw new Error(`Cloudflare API error: ${errorMessage}`);
    }

    return data.result;
  }

  /**
   * Get a custom hostname by ID
   */
  async getCustomHostname(
    hostnameId: string
  ): Promise<CloudflareCustomHostname> {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/custom_hostnames/${hostnameId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data: CloudflareResponse<CloudflareCustomHostname> =
      await response.json();

    if (!data.success) {
      const errorMessage = data.errors
        .map((e) => e.message)
        .join(', ');
      throw new Error(`Cloudflare API error: ${errorMessage}`);
    }

    return data.result;
  }

  /**
   * Find a custom hostname by hostname string
   */
  async findCustomHostnameByName(
    hostname: string
  ): Promise<CloudflareCustomHostname | null> {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/custom_hostnames?hostname=${encodeURIComponent(hostname)}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data: CloudflareResponse<CloudflareCustomHostname[]> =
      await response.json();

    if (!data.success) {
      const errorMessage = data.errors
        .map((e) => e.message)
        .join(', ');
      throw new Error(`Cloudflare API error: ${errorMessage}`);
    }

    return data.result.length > 0 ? data.result[0] : null;
  }

  /**
   * Delete a custom hostname
   */
  async deleteCustomHostname(hostnameId: string): Promise<void> {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/custom_hostnames/${hostnameId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data: CloudflareResponse<{ id: string }> = await response.json();

    if (!data.success) {
      const errorMessage = data.errors
        .map((e) => e.message)
        .join(', ');
      throw new Error(`Cloudflare API error: ${errorMessage}`);
    }
  }

  /**
   * Refresh/retry SSL for a custom hostname
   */
  async refreshCustomHostname(
    hostnameId: string
  ): Promise<CloudflareCustomHostname> {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/custom_hostnames/${hostnameId}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ssl: {
            method: 'http',
            type: 'dv',
          },
        }),
      }
    );

    const data: CloudflareResponse<CloudflareCustomHostname> =
      await response.json();

    if (!data.success) {
      const errorMessage = data.errors
        .map((e) => e.message)
        .join(', ');
      throw new Error(`Cloudflare API error: ${errorMessage}`);
    }

    return data.result;
  }

  /**
   * Map Cloudflare status to our domain status
   */
  static mapToDomainStatus(
    cfHostname: CloudflareCustomHostname
  ): 'pending' | 'verifying' | 'active' | 'failed' | 'expired' {
    // Check SSL status first
    if (cfHostname.ssl.status === 'expired') {
      return 'expired';
    }

    // Map based on hostname status and SSL status
    switch (cfHostname.status) {
      case 'active':
        if (cfHostname.ssl.status === 'active') {
          return 'active';
        }
        // Hostname active but SSL still provisioning
        return 'verifying';

      case 'pending':
        if (
          cfHostname.ssl.status === 'pending_validation' ||
          cfHostname.ssl.status === 'pending_issuance' ||
          cfHostname.ssl.status === 'pending_deployment'
        ) {
          return 'verifying';
        }
        return 'pending';

      case 'moved':
      case 'deleted':
      case 'pending_deletion':
        return 'failed';

      default:
        return 'pending';
    }
  }

  /**
   * Map Cloudflare SSL status to our SSL status
   */
  static mapToSslStatus(
    cfSslStatus: CloudflareSslStatus
  ): 'pending' | 'active' | 'expired' {
    switch (cfSslStatus) {
      case 'active':
        return 'active';
      case 'expired':
        return 'expired';
      default:
        return 'pending';
    }
  }

  // ============================================
  // DNS Record Management Methods
  // ============================================

  /**
   * Create DNS records for a subdomain
   * Creates an A record pointing to Firebase Hosting IP (required for SSL)
   * and a TXT record for Firebase hosting verification
   */
  async createSubdomainRecord(
    subdomain: string,
    proxied: boolean = true,
    hostingSiteId?: string
  ): Promise<CloudflareDnsRecord> {
    const fullHostname = `${subdomain}.${SAAS_DOMAIN}`;

    // Check if A record already exists
    const existing = await this.findDnsRecordByName(fullHostname, 'A');
    if (existing) {
      console.log(`A record already exists for ${fullHostname}`);
      return existing;
    }

    // Create the A record pointing to Firebase Hosting IP
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/dns_records`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'A',
          name: subdomain, // Cloudflare will append the zone domain
          content: FIREBASE_HOSTING_IP, // Point to Firebase Hosting IP
          proxied: proxied, // Enable Cloudflare proxy for SSL
          ttl: 1, // Auto TTL when proxied
        }),
      }
    );

    const data: CloudflareResponse<CloudflareDnsRecord> = await response.json();

    if (!data.success) {
      const errorMessage = data.errors.map((e) => e.message).join(', ');
      throw new Error(`Cloudflare DNS API error: ${errorMessage}`);
    }

    // If hosting site ID provided, also create TXT record for Firebase verification
    if (hostingSiteId) {
      await this.createHostingTxtRecord(subdomain, hostingSiteId);
    }

    return data.result;
  }

  /**
   * Create TXT record for Firebase Hosting verification
   */
  async createHostingTxtRecord(
    subdomain: string,
    hostingSiteId: string
  ): Promise<CloudflareDnsRecord | null> {
    const fullHostname = `${subdomain}.${SAAS_DOMAIN}`;
    // TXT record content must be wrapped in quotation marks for Cloudflare
    const txtValue = `"hosting-site=${hostingSiteId}"`;

    // Check if TXT record already exists
    const existing = await this.findDnsRecordByName(fullHostname, 'TXT');
    if (existing && existing.content === txtValue) {
      console.log(`TXT record already exists for ${fullHostname}`);
      return existing;
    }

    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/dns_records`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'TXT',
          name: subdomain,
          content: txtValue,
          ttl: 1,
        }),
      }
    );

    const data: CloudflareResponse<CloudflareDnsRecord> = await response.json();

    if (!data.success) {
      // TXT record failure shouldn't block the main A record creation
      console.error(`Failed to create TXT record: ${data.errors.map((e) => e.message).join(', ')}`);
      return null;
    }

    return data.result;
  }

  /**
   * Find a DNS record by name and optionally by type
   */
  async findDnsRecordByName(
    name: string,
    type?: CloudflareDnsRecordType
  ): Promise<CloudflareDnsRecord | null> {
    let url = `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/dns_records?name=${encodeURIComponent(name)}`;
    if (type) {
      url += `&type=${type}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data: CloudflareResponse<CloudflareDnsRecord[]> = await response.json();

    if (!data.success) {
      const errorMessage = data.errors.map((e) => e.message).join(', ');
      throw new Error(`Cloudflare DNS API error: ${errorMessage}`);
    }

    return data.result.length > 0 ? data.result[0] : null;
  }

  /**
   * Delete a DNS record by ID
   */
  async deleteDnsRecord(recordId: string): Promise<void> {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${this.zoneId}/dns_records/${recordId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data: CloudflareResponse<{ id: string }> = await response.json();

    if (!data.success) {
      const errorMessage = data.errors.map((e) => e.message).join(', ');
      throw new Error(`Cloudflare DNS API error: ${errorMessage}`);
    }
  }

  /**
   * Delete all subdomain DNS records (A and TXT) by subdomain name
   */
  async deleteSubdomainRecord(subdomain: string): Promise<boolean> {
    const fullHostname = `${subdomain}.${SAAS_DOMAIN}`;
    let deleted = false;

    // Delete A record
    const aRecord = await this.findDnsRecordByName(fullHostname, 'A');
    if (aRecord) {
      await this.deleteDnsRecord(aRecord.id);
      deleted = true;
    }

    // Delete TXT record (hosting verification)
    const txtRecord = await this.findDnsRecordByName(fullHostname, 'TXT');
    if (txtRecord) {
      await this.deleteDnsRecord(txtRecord.id);
      deleted = true;
    }

    // Also check for legacy CNAME record and delete if exists
    const cnameRecord = await this.findDnsRecordByName(fullHostname, 'CNAME');
    if (cnameRecord) {
      await this.deleteDnsRecord(cnameRecord.id);
      deleted = true;
    }

    return deleted;
  }
}
