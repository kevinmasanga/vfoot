import express, { Request, Response } from "express";
import path from "path";
import helmet from "helmet";
import compression from "compression";
import hpp from "hpp";
import { rateLimit } from "express-rate-limit";
import { router } from "./routes/index";
import { logger } from "./middlewares/logEvents";
import { logErrors } from "./middlewares/errorLog";
import cookieParser from "cookie-parser";
import { controlCorsOption } from "./controllers/corsOptions.controller";
import cors from "cors";

// Rate limiting configuration
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per `window`
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: {
        success: false,
        message: "Too many requests from this IP, please try again after 15 minutes"
    }
});

export const app = express();

// Security Middlewares
app.use(helmet()); // Sets various HTTP headers
app.use(hpp());    // Prevents HTTP Parameter Pollution
app.use(limiter);  // Basic rate limiting

// Performance Middleware
app.use(compression()); // Gzip compression

// Custom logging
app.use(logger);
app.use(cors(controlCorsOption));

// Built-in middleware
app.use(express.json({ limit: "1mb" })); // Limit JSON payload size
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



