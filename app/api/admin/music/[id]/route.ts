import { withHandler } from "@/server/middleware/with-handler";
import { withAuth } from "@/server/middleware/with-auth";
import * as musicController from "@/server/controllers/music.controller";

export const GET = withHandler(withAuth(musicController.show));
export const PATCH = withHandler(withAuth(musicController.update));
export const DELETE = withHandler(withAuth(musicController.destroy));
