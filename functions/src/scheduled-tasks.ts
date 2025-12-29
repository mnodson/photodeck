import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getApps, initializeApp } from 'firebase-admin/app';
import { cloudflareApiToken, cloudflareZoneId } from './config';
import { CloudflareService } from './cloudflare-service';

/**
 * Scheduled function to check and update domain statuses
 * Runs every hour to update SSL status for pending/verifying domains
 */
export const checkDomainStatuses = onSchedule(
  {
    schedule: 'every 1 hours',
    secrets: [cloudflareApiToken, cloudflareZoneId],
    timeoutSeconds: 300,
    memory: '256MiB',
  },
  async () => {
    // Initialize Firebase Admin if not already initialized
    if (getApps().length === 0) {
      initializeApp();
    }
    const db = getFirestore();

    console.log('Starting scheduled domain status check...');

    try {
      // Find all tenants with pending or verifying custom domains
      const tenantsSnapshot = await db
        .collection('tenants')
        .where('customDomainConfig.status', 'in', ['pending', 'verifying'])
        .get();

      if (tenantsSnapshot.empty) {
        console.log('No pending domains to check');
        return;
      }

      console.log(`Found ${tenantsSnapshot.size} domains to check`);

      const cloudflare = new CloudflareService(
        cloudflareApiToken.value(),
        cloudflareZoneId.value()
      );

      const updates: Promise<void>[] = [];

      for (const doc of tenantsSnapshot.docs) {
        const tenant = doc.data();
        const hostnameId = tenant.customDomainConfig?.cloudflareHostnameId;

        if (!hostnameId) {
          console.warn(`Tenant ${doc.id} has no cloudflareHostnameId`);
          continue;
        }

        updates.push(
          (async () => {
            try {
              const cfHostname =
                await cloudflare.getCustomHostname(hostnameId);

              const newStatus =
                CloudflareService.mapToDomainStatus(cfHostname);
              const newSslStatus = CloudflareService.mapToSslStatus(
                cfHostname.ssl.status
              );

              const updateData: Record<string, unknown> = {
                'customDomainConfig.status': newStatus,
                'customDomainConfig.ssl.status': newSslStatus,
                'customDomainConfig.lastCheckedAt':
                  FieldValue.serverTimestamp(),
                'customDomainConfig.updatedAt': FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp(),
              };

              // If domain is now active, update the main domain field
              if (
                newStatus === 'active' &&
                tenant.customDomainConfig.hostname
              ) {
                updateData['domain'] = tenant.customDomainConfig.hostname;
                console.log(
                  `Domain ${tenant.customDomainConfig.hostname} is now active for tenant ${doc.id}`
                );
              }

              // If domain failed, add error message
              if (newStatus === 'failed') {
                updateData['customDomainConfig.errorMessage'] =
                  'Domain verification failed. Please check your DNS settings.';
                console.warn(
                  `Domain ${tenant.customDomainConfig.hostname} failed for tenant ${doc.id}`
                );
              }

              await db.collection('tenants').doc(doc.id).update(updateData);

              console.log(
                `Updated tenant ${doc.id}: ${tenant.customDomainConfig.status} -> ${newStatus}`
              );
            } catch (err) {
              console.error(`Error checking domain for tenant ${doc.id}:`, err);
            }
          })()
        );
      }

      await Promise.all(updates);

      console.log('Domain status check completed');
    } catch (err) {
      console.error('Error in scheduled domain check:', err);
      throw err;
    }
  }
);
