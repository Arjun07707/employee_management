import { paginated } from "@/server/http/api-response";
import { withApi } from "@/server/http/with-api";
import { listLeaves } from "@/server/services/leave.service";
import { leaveQuerySchema } from "@/shared/schemas/leave.schema";

export const GET = withApi({ roles: ["admin", "viewer"] }, async (request) => {
  const query = leaveQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  const result = await listLeaves(query);
  return paginated(result.items, result.pagination);
});
