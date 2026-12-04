import { appSettingsController } from '../../../../../../../server/container';
import { handleRouteError } from '../../../../../../../server/http/errors';

export const runtime = 'nodejs';

export async function PUT(req: Request, { params }: { params: Promise<{ orgId: string }> }) {
  try {
    return await appSettingsController.setAuditRetention(req, (await params).orgId);
  } catch (err) {
    return handleRouteError(err);
  }
}
