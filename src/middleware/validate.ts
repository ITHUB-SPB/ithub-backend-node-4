import type { Request, Response, NextFunction } from "express";
import * as z from "zod";
import { formatError } from "./format-result.js";

export default function validate<T extends z.ZodTypeAny>(
  schema: T,
  kind: "body" | "query" | "params",
) {
  return (request: Request, response: Response, next: NextFunction) => {
    let raw: unknown;

    if (kind === "body") {
      raw = {
        ...request.body,
        accountEmail: request.headers["authorization"],
        id: request.params["id"],
      };
    } else if (kind === "query") {
      raw = request.query;
    } else {
      raw = request.params;
    }

    const result = schema.safeParse(raw);

    if (!result.success) {
      const details = result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      formatError(response, `Validation failed: ${details}`, "400");
      return;
    }

    if (kind === "body") {
      request.body = result.data;
    } else if (kind === "query") {
      (request as Request & { validatedQuery?: unknown }).validatedQuery =
        result.data;
    }

    next();
  };
}