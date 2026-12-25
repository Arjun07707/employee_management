import { ok } from "@/server/http/api-response";
import { UnauthorizedError } from "@/server/http/errors";
import { withApi } from "@/server/http/with-api";
import { getOwnProfile } from "@/server/services/employee.service";

export const GET = withApi(
  { roles: ["admin", "viewer", "employee"] },
  async (_request, { user }) => {
    if (!user) throw new UnauthorizedError();
    return ok(await getOwnProfile(user.id));
  },
);
