import { appSettingsController } from '../../../../../../server/container';
import { handleRouteError } from '../../../../../../server/http/errors';

export const runtime = 'nodejs';

export async function GET() {
  try {
    return await appSettingsController.getAuditRetention();
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: Request) {
  try {
    return await appSettingsController.setAuditRetention(req);
  } catch (err) {
    return handleRouteError(err);
  }
}
