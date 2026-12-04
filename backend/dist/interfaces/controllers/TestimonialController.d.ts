import type { Request, Response, NextFunction } from 'express';
import { TestimonialRepository } from '../../infrastructure/db/repositories/TestimonialRepository.js';
export declare class TestimonialController {
    private readonly repository;
    constructor(repository: TestimonialRepository);
    listAdmin: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    get: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    create: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    update: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    remove: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    publish: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    listPublic: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=TestimonialController.d.ts.map