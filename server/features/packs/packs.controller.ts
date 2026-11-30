import { getSessionAdmin } from '../../http/auth-guard';
import { okResponse } from '../../http/envelope';
import { PacksService } from './packs.service';

export class PacksController {
  constructor(private service: PacksService = new PacksService()) {}

  async getOrgSummary(orgId: string) {
    await getSessionAdmin();
    return okResponse(await this.service.getOrgSummary(orgId), 'Pack summary retrieved.');
  }
}
export default PacksController;
