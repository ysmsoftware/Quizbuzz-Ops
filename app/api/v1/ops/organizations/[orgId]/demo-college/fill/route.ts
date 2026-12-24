import { demoCollegeController } from '../../../../../../../../server/container';
import { handleRouteError } from '../../../../../../../../server/http/errors';

export const runtime = 'nodejs';

export async function POST(req: Request, context: { params: Promise<{ orgId: string }> }) {
  try {
    return await demoCollegeController.fill(req, (await context.params).orgId);
  } catch (err) {
    return handleRouteError(err);
  }
}
