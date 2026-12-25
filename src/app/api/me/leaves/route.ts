import { created, ok } from "@/server/http/api-response";
import { UnauthorizedError } from "@/server/http/errors";
import { parseJson } from "@/server/http/parse-body";
import { withApi } from "@/server/http/with-api";
import { applyForLeave, listOwnLeaves } from "@/server/services/leave.service";
import { applyLeaveSchema } from "@/shared/schemas/leave.schema";

export const GET = withApi(
  { roles: ["admin", "viewer", "employee"] },
  async (_request, { user }) => {
    if (!user) throw new UnauthorizedError();
    return ok(await listOwnLeaves(user.id));
  },
);

export const POST = withApi(
  { roles: ["admin", "viewer", "employee"] },
  async (request, { user }) => {
    if (!user) throw new UnauthorizedError();
    const input = await parseJson(request, applyLeaveSchema);
    return created(
      await applyForLeave(user.id, input),
      "Leave application submitted",
    );
  },
);
