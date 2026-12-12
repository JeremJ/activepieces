import { HttpMethod } from '@activepieces/pieces-common';
import { PieceAuth } from '@activepieces/pieces-framework';
import { GainflowAccountBalance, gainflowApi } from './common/client';

async function readBalance(apiKey: string): Promise<GainflowAccountBalance> {
  return gainflowApi.sendRequest<GainflowAccountBalance>({
    apiKey,
    method: HttpMethod.GET,
    path: '/v1/account/balance',
  });
}

export const gainflowAuth = PieceAuth.SecretText({
  displayName: 'API Key',
  description: `To get your Gainflow API key:
1. Sign in at [app.gainflow.ai](https://app.gainflow.ai).
2. Open [API Keys](https://app.gainflow.ai/api-keys) and click **Create key**.
3. Copy the key (it starts with \`gf_live_\`) and paste it here.

Every new account gets 1,000 free credits.`,
  required: true,
  validate: async ({ auth }) => {
    try {
      await readBalance(auth);
      return { valid: true };
    } catch {
      return {
        valid: false,
        error: 'Invalid API key. Copy it again from app.gainflow.ai/api-keys.',
      };
    }
  },
  getConnectionIdentifier: async ({ auth }) => {
    try {
      const balance = await readBalance(auth);
      if (!balance.plan) {
        return undefined;
      }
      return balance.account_id
        ? `Gainflow ${balance.plan} plan (account ${balance.account_id.slice(0, 8)})`
        : `Gainflow ${balance.plan} plan`;
    } catch {
      return undefined;
    }
  },
});
