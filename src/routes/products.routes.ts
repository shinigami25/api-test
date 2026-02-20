import { Router, Request, Response, NextFunction } from 'express';
import { productService } from '../services/product.service';
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  dbQuerySchema,
  DbType,
} from '../validators/product.validator';

const router = Router();

// Middleware to parse and validate db query param
const parseDbQuery = (req: Request): DbType => {
  const result = dbQuerySchema.safeParse(req.query);
  return result.success ? result.data.db : 'pg';
};

// GET /products - List all products
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dbType = parseDbQuery(req);
    const result = await productService.getAllProducts(dbType);

    res.json({
      success: true,
      data: result.data,
      cached: result.cached,
      source: result.source,
    });
  } catch (error) {
    next(error);
  }
});

// GET /products/:id - Get product by ID
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dbType = parseDbQuery(req);
    const idValidation = productIdSchema.safeParse(req.params);

    if (!idValidation.success) {
      res.status(400).json({
        success: false,
        error: 'Invalid product ID',
        details: idValidation.error.issues,
      });
      return;
    }

    const id = idValidation.data.id;
    const result = await productService.getProductById(id, dbType);

    if (!result.data) {
      res.status(404).json({
        success: false,
        error: 'Product not found',
      });
      return;
    }

    res.json({
      success: true,
      data: result.data,
      cached: result.cached,
      source: result.source,
    });
  } catch (error) {
    next(error);
  }
});

// POST /products - Create product
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dbType = parseDbQuery(req);
    const validation = createProductSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.error.issues,
      });
      return;
    }

    const result = await productService.createProduct(validation.data, dbType);

    res.status(201).json({
      success: true,
      data: result.data,
      source: result.source,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /products/:id - Update product
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dbType = parseDbQuery(req);
    const idValidation = productIdSchema.safeParse(req.params);

    if (!idValidation.success) {
      res.status(400).json({
        success: false,
        error: 'Invalid product ID',
        details: idValidation.error.issues,
      });
      return;
    }

    const bodyValidation = updateProductSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: bodyValidation.error.issues,
      });
      return;
    }

    const id = idValidation.data.id;
    const result = await productService.updateProduct(id, bodyValidation.data, dbType);

    if (!result.data) {
      res.status(404).json({
        success: false,
        error: 'Product not found',
      });
      return;
    }

    res.json({
      success: true,
      data: result.data,
      source: result.source,
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /products/:id - Delete product
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dbType = parseDbQuery(req);
    const idValidation = productIdSchema.safeParse(req.params);

    if (!idValidation.success) {
      res.status(400).json({
        success: false,
        error: 'Invalid product ID',
        details: idValidation.error.issues,
      });
      return;
    }

    const id = idValidation.data.id;
    const result = await productService.deleteProduct(id, dbType);

    if (!result.success) {
      res.status(404).json({
        success: false,
        error: 'Product not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Product deleted successfully',
      source: result.source,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
