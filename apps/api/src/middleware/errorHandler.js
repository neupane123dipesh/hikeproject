import { ZodError } from 'zod';
import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

function normaliseError(error) {
  if (error instanceof HttpError) {
    return { status: error.status, message: error.message, details: error.details };
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    return { status: 422, message: 'Some fields need your attention', details };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return { status: 422, message: 'Validation failed', details };
  }

  if (error instanceof mongoose.Error.CastError) {
    return { status: 400, message: 'Invalid identifier supplied' };
  }

  if (error?.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0] || 'field';
    return { status: 409, message: `That ${field} is already in use` };
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return {
        status: 413,
        message: `Images must be smaller than ${Math.round(env.maxUploadBytes / 1024 / 1024)}MB`,
      };
    }
    return { status: 400, message: error.message };
  }

  if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
    return { status: 401, message: 'Invalid or expired token' };
  }

  return { status: 500, message: 'An unexpected server error occurred' };
}

export function errorHandler(error, req, res, next) {
  const { status, message, details } = normaliseError(error);

  if (status >= 500 && env.nodeEnv !== 'test') {
    console.error(error);
  }

  res.status(status).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}
