import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { connectDB } from "./config/mongodb.js";
import authRouter from "./routes/authRouter.js";
import workspaceRouter from "./routes/workspaceRouter.js";
import publicApiRouter from "./routes/publicApiRouter.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

const app = express();
await connectDB();

app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.send("Nuvio API working");
});

app.use("/api/auth", authRouter);
app.use("/api/workspaces", workspaceRouter);
app.use("/api/v1", publicApiRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Example app listening on port ${env.PORT}`);
});
