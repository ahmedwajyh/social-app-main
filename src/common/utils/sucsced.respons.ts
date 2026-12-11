import type { NextFunction, Request, Response, RequestHandler } from "express";

export const successresponse = (
    fn: (body: any) => Promise<any>
): RequestHandler => {

    return async (req: Request, res: Response, next: NextFunction) => {

        try {

            const data = await fn(req.body);

            return res.status(200).json({
                message: true,
                status: 200,
                data,
                extra: "done"
            });

        } catch (error) {
            return next(error);
        }
    };
};