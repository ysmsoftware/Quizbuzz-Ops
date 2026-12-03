import { failedJobsController } from '../../../../../../server/container';
import { handleRouteError } from '../../../../../../server/http/errors';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    return await failedJobsController.act(req, 'discard');
  } catch (err) {
    return handleRouteError(err);
  }
}
