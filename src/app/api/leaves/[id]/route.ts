import { ok } from "@/server/http/api-response";
import { UnauthorizedError } from "@/server/http/errors";
import { parseJson } from "@/server/http/parse-body";
import { withApi } from "@/server/http/with-api";
import { reviewLeave } from "@/server/services/leave.service";
import { reviewLeaveSchema } from "@/shared/schemas/leave.schema";

export const PATCH = withApi<{ id: string }>(
  { roles: ["admin"] },
  async (request, { params, user }) => {
    if (!user) throw new UnauthorizedError();
    const input = await parseJson(request, reviewLeaveSchema);
    const leave = await reviewLeave(params.id, user.id, input);
    return ok(
      leave,
      leave.status === "approved" ? "Leave approved" : "Leave rejected",
    );
  },
);
