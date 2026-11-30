import { queryMainDb } from '../../db/main-db-pool';

// Needs prisma/grants/010_quizbuzz_ops_packs.sql on the main DB. payments.amount is in paise.
export class PacksRepository {
  listOrgPacks(orgId: string) {
    return queryMainDb(
      `SELECT pk.id, pk.title, pk.status::text AS status, pk."priceRupees", pk."createdAt",
         (SELECT COUNT(*)::int FROM pack_enrollments e
            WHERE e."packId" = pk.id AND e.status NOT IN ('PENDING_PAYMENT', 'CANCELLED')) AS enrollments,
         (SELECT COALESCE(SUM(pay.amount), 0)::bigint FROM payments pay
            JOIN pack_enrollments e ON pay."packEnrollmentId" = e.id
            WHERE e."packId" = pk.id AND pay.status = 'SUCCESS' AND pay."isDeleted" = false) AS revenue
       FROM packs pk
       WHERE pk."organizationId" = $1
       ORDER BY pk."createdAt" DESC`,
      [orgId],
    );
  }
}
export default PacksRepository;
