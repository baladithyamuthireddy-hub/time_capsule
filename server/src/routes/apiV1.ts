import { Router } from 'express';
import {
  handleBirthdayDiscovery,
  handleEarthquakes,
  handleGeocode,
  handleHistory,
  handleMusic,
  handleNasa,
  handleWeather,
  handleWeatherTrend,
  handleWikiImage,
  handleYearProfile,
} from '../controllers/dataController.js';

export const apiV1Router = Router();

apiV1Router.get('/geocode', handleGeocode);
apiV1Router.get('/weather', handleWeather);
apiV1Router.get('/weather-trend', handleWeatherTrend);
apiV1Router.get('/nasa', handleNasa);
apiV1Router.get('/history', handleHistory);
apiV1Router.get('/birthday-discovery', handleBirthdayDiscovery);
apiV1Router.get('/year-profile', handleYearProfile);
apiV1Router.get('/music', handleMusic);
apiV1Router.get('/wiki-image', handleWikiImage);
apiV1Router.get('/earthquakes', handleEarthquakes);
