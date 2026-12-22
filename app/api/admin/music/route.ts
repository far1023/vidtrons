import { withHandler } from "@/server/middleware/with-handler";
import { withAuth } from "@/server/middleware/with-auth";
import * as musicController from "@/server/controllers/music.controller";

export const GET = withHandler(withAuth(musicController.index));
export const POST = withHandler(withAuth(musicController.store));
