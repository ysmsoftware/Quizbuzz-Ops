import { packsController } from '../../../../../../../server/container';
import { handleRouteError } from '../../../../../../../server/http/errors';

export const runtime = 'nodejs';

// Read-only: this organization's quiz packs with confirmed enrolments and revenue.
export async function GET(_req: Request, context: { params: Promise<{ orgId: string }> }) {
  try {
    const { orgId } = await context.params;
    return await packsController.getOrgSummary(orgId);
  } catch (err) {
    return handleRouteError(err);
  }
}
