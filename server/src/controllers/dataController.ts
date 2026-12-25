import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler.js';
import {
  earthquakesQuerySchema,
  geocodeQuerySchema,
  historyQuerySchema,
  musicQuerySchema,
  nasaQuerySchema,
  weatherQuerySchema,
  wikiImageQuerySchema,
} from '../schemas/queries.js';
import { getWikiImage } from '../services/mediaService.js';
import { getMusicForYear } from '../services/musicService.js';
import { getNasaSpaceData } from '../services/nasaService.js';
import { geocodeLocation, getHistoricalWeather, getWeatherTrend } from '../services/openMeteoService.js';
import { getEarthquakesForDate } from '../services/usgsService.js';
import { getOnThisDayHistory } from '../services/wikimediaService.js';
import { getBirthdayDiscovery } from '../services/indiaDiscoveryService.js';
import { getYearProfile } from '../services/yearProfileService.js';

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Invalid query parameters.',
      z.flattenError(result.error).fieldErrors,
    );
  }
  return result.data;
}

export async function handleGeocode(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { q, count } = parseOrThrow(geocodeQuerySchema, req.query);
    const data = await geocodeLocation(q, count);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleWeather(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date, lat, lon } = parseOrThrow(weatherQuerySchema, req.query);
    const data = await getHistoricalWeather(date, lat, lon);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleWeatherTrend(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date, lat, lon } = parseOrThrow(weatherQuerySchema, req.query);
    const data = await getWeatherTrend(date, lat, lon);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleNasa(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date } = parseOrThrow(nasaQuerySchema, req.query);
    const data = await getNasaSpaceData(date);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleHistory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date } = parseOrThrow(historyQuerySchema, req.query);
    const data = await getOnThisDayHistory(date);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleWikiImage(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { title } = parseOrThrow(wikiImageQuerySchema, req.query);
    const data = await getWikiImage(title);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleBirthdayDiscovery(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date } = parseOrThrow(historyQuerySchema, req.query);
    const data = await getBirthdayDiscovery(date);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleMusic(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { year } = parseOrThrow(musicQuerySchema, req.query);
    const data = await getMusicForYear(year);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleYearProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date } = parseOrThrow(historyQuerySchema, req.query);
    const data = await getYearProfile(date);
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleEarthquakes(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { date, lat, lon, radiusKm, minMagnitude } = parseOrThrow(
      earthquakesQuerySchema,
      req.query,
    );
    const data = await getEarthquakesForDate(date, {
      latitude: lat,
      longitude: lon,
      radiusKm,
      minMagnitude,
    });
    res.setHeader('X-Cache', data.cache.toUpperCase());
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}
