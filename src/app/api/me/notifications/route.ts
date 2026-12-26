import { ok } from "@/server/http/api-response";
import { UnauthorizedError } from "@/server/http/errors";
import { withApi } from "@/server/http/with-api";
import { listNotificationsForUser } from "@/server/services/notification.service";

export const GET = withApi(
  { roles: ["admin", "viewer", "employee"] },
  async (_request, { user }) => {
    if (!user) throw new UnauthorizedError();
    return ok(await listNotificationsForUser(user.id));
  },
);
