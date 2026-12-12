import {
  AuthenticationType,
  httpClient,
  HttpMethod,
  QueryParams,
} from '@activepieces/pieces-common';

async function sendRequest<T>({
  apiKey,
  method,
  path,
  body,
  queryParams,
}: {
  apiKey: string;
  method: HttpMethod;
  path: string;
  body?: Record<string, unknown>;
  queryParams?: QueryParams;
}): Promise<T> {
  const response = await httpClient.sendRequest<T>({
    method,
    url: `${GAINFLOW_API_URL}${path}`,
    body,
    queryParams,
    authentication: { type: AuthenticationType.BEARER_TOKEN, token: apiKey },
  });
  return response.body;
}

function countryCode(value: string | undefined): string | undefined {
  const code = value?.trim().toUpperCase();
  return code && code.length > 0 ? code : undefined;
}

function joinList(values: readonly string[] | null | undefined): string | null {
  return values && values.length > 0 ? values.join(', ') : null;
}

function withoutUndefined(
  object: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined)
  );
}

export const gainflowApi = { sendRequest, countryCode, joinList, withoutUndefined };

export const GAINFLOW_API_URL = 'https://api.gainflow.ai';

export const COUNTRY_DESCRIPTION =
  'Optional two-letter country code (US, GB, DE...) to read the site as a visitor from that country.';

export type GainflowMeta = {
  request_id: string;
  status_code?: number;
  cached?: boolean;
  fetched_at?: string;
  truncated?: boolean;
  credits_used?: number;
  credits_remaining?: number;
};

export type GainflowAccountBalance = {
  account_id?: string;
  plan?: string;
  available_credits?: number;
};
