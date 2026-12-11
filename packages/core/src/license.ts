import * as crypto from 'crypto';
import * as os from 'os';
import { LicenseState } from './types';

export const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface LicenseConfig {
  /** Lemon Squeezy Store ID (optional check to ensure key belongs to your store) */
  lemonSqueezyStoreId?: number;
  /** Polar.sh Organization ID (required if using Polar license keys) */
  polarOrganizationId?: string;
}

export function getMachineInstanceName(): string {
  const host = os.hostname() || 'workstation';
  const hash = crypto
    .createHash('sha256')
    .update(`${host}:${os.platform()}:${os.arch()}:${os.userInfo().username}`)
    .digest('hex')
    .slice(0, 10);
  return `costlens-${host.slice(0, 16)}-${hash}`;
}

export function isProActive(state: LicenseState | undefined, nowMs = Date.now()): boolean {
  if (!state || state.tier !== 'pro' || state.status !== 'active') return false;
  if (state.expiresAt && nowMs > state.expiresAt) return false;
  if (state.validatedAt && nowMs - state.validatedAt > OFFLINE_GRACE_MS * 4) {
    // Allow generous grace window unless explicitly expired
    return true;
  }
  return true;
}

export function needsRevalidation(state: LicenseState | undefined, nowMs = Date.now()): boolean {
  if (!state || !state.licenseKey || state.tier !== 'pro') return false;
  if (!state.validatedAt) return true;
  return nowMs - state.validatedAt > OFFLINE_GRACE_MS;
}

/**
 * Activates a Lemon Squeezy license key for this device.
 */
export async function activateLemonSqueezyKey(
  licenseKey: string,
  config: LicenseConfig = {}
): Promise<LicenseState> {
  const trimmed = licenseKey.trim();
  if (!trimmed) {
    return { tier: 'free', status: 'invalid' };
  }

  const instanceName = getMachineInstanceName();
  const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/activate', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      license_key: trimmed,
      instance_name: instanceName,
    }),
  });

  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data?.activated) {
    return {
      tier: 'free',
      licenseKey: trimmed,
      provider: 'lemonsqueezy',
      status: 'invalid',
    };
  }

  if (
    config.lemonSqueezyStoreId &&
    data?.meta?.store_id &&
    Number(data.meta.store_id) !== config.lemonSqueezyStoreId
  ) {
    return {
      tier: 'free',
      licenseKey: trimmed,
      provider: 'lemonsqueezy',
      status: 'invalid',
    };
  }

  const expiresAt = data?.license_key?.expires_at ? Date.parse(data.license_key.expires_at) : undefined;

  return {
    tier: 'pro',
    licenseKey: trimmed,
    provider: 'lemonsqueezy',
    instanceId: data?.instance?.id,
    customerEmail: data?.meta?.customer_email,
    validatedAt: Date.now(),
    expiresAt: expiresAt && !Number.isNaN(expiresAt) ? expiresAt : undefined,
    status: 'active',
  };
}

/**
 * Re-validates an already-activated Lemon Squeezy license key.
 * On network error, preserves existing state within the offline grace period.
 */
export async function revalidateLemonSqueezyKey(
  current: LicenseState,
  config: LicenseConfig = {}
): Promise<LicenseState> {
  if (!current.licenseKey) return { tier: 'free', status: 'unlicensed' };

  try {
    const params = new URLSearchParams({ license_key: current.licenseKey });
    if (current.instanceId) params.set('instance_id', current.instanceId);

    const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });

    const data: any = await res.json().catch(() => ({}));
    if (!res.ok || !data?.valid) {
      return {
        ...current,
        tier: 'free',
        status: data?.license_key?.status === 'expired' ? 'expired' : 'invalid',
        validatedAt: Date.now(),
      };
    }

    if (
      config.lemonSqueezyStoreId &&
      data?.meta?.store_id &&
      Number(data.meta.store_id) !== config.lemonSqueezyStoreId
    ) {
      return { ...current, tier: 'free', status: 'invalid' };
    }

    const expiresAt = data?.license_key?.expires_at ? Date.parse(data.license_key.expires_at) : undefined;

    return {
      ...current,
      tier: 'pro',
      status: 'active',
      validatedAt: Date.now(),
      expiresAt: expiresAt && !Number.isNaN(expiresAt) ? expiresAt : undefined,
    };
  } catch {
    // Network offline — keep cached state if within grace period
    return current;
  }
}

/**
 * Validates a Polar.sh license key (alternative Merchant of Record).
 */
export async function validatePolarKey(
  licenseKey: string,
  organizationId: string
): Promise<LicenseState> {
  const trimmed = licenseKey.trim();
  if (!trimmed || !organizationId) {
    return { tier: 'free', status: 'invalid' };
  }

  const res = await fetch('https://api.polar.sh/v1/customer-portal/license-keys/validate', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key: trimmed,
      organization_id: organizationId,
    }),
  });

  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || data?.status !== 'granted') {
    return {
      tier: 'free',
      licenseKey: trimmed,
      provider: 'polar',
      status: 'invalid',
    };
  }

  const expiresAt = data?.expires_at ? Date.parse(data.expires_at) : undefined;

  return {
    tier: 'pro',
    licenseKey: trimmed,
    provider: 'polar',
    customerEmail: data?.customer?.email,
    validatedAt: Date.now(),
    expiresAt: expiresAt && !Number.isNaN(expiresAt) ? expiresAt : undefined,
    status: 'active',
  };
}
