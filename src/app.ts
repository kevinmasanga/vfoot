import express, { Request, Response } from "express";
import path from "path";
import { router } from "./routes/index";
import { logger } from "./middlewares/logEvents";
import { logErrors } from "./middlewares/errorLog";
import cookieParser from "cookie-parser";
import { controlCorsOption } from "./controllers/corsOptions.controller";
import cors from "cors";

export const app = express();
//custom middlewares
app.use(logger);
app.use(cors(controlCorsOption));

//built-in middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(path.join(__dirname, "uploads")));
app.use(cookieParser());

app.use("/api/v1/", router);

//for error log
app.use(logErrors);
//for routes that don't exist
app.all(/.*/, (req: Request, res: Response) => {
    res.status(404);
    if (req.accepts("html")) {
        res.sendFile("/views/404.html", { root: __dirname });
    } else if (req.accepts("json")) {
        res.json({ error: "404 Not Found" });
    } else {
        res.type("txt").send("404 Not Found");
    }
});



