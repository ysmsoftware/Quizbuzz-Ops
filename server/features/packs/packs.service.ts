import { PacksRepository } from './packs.repository';
import { OrgPackRow, OrgPacksSummary } from './packs.types';

export class PacksService {
  constructor(private repo: PacksRepository = new PacksRepository()) {}

  async getOrgSummary(orgId: string): Promise<OrgPacksSummary> {
    const packs: OrgPackRow[] = (await this.repo.listOrgPacks(orgId)).map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      priceRupees: Number(r.priceRupees),
      enrollments: Number(r.enrollments),
      revenue: Number(r.revenue) / 100, // paise to INR
      createdAt: new Date(r.createdAt).toISOString(),
    }));
    return {
      total: packs.length,
      live: packs.filter((p) => p.status === 'PUBLISHED').length,
      enrollments: packs.reduce((s, p) => s + p.enrollments, 0),
      revenue: packs.reduce((s, p) => s + p.revenue, 0),
      packs,
    };
  }
}
export default PacksService;
