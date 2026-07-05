import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import dashboardRouter from "./dashboard.js";
import financeRouter from "./finance.js";
import reviewsRouter from "./reviews.js";
import sharesRouter from "./shares.js";
import decisionsRouter from "./decisions.js";
import eventsRouter from "./events.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(financeRouter);
router.use(reviewsRouter);
router.use(sharesRouter);
router.use(decisionsRouter);
router.use(eventsRouter);

export default router;
