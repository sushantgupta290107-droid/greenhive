/**
 * Eco Map & Environmental Locations Service
 * Handles map bins, recycling depots, live city AQI data, geolocation, and NGOs.
 */

import { request } from './apiClient';

export const mapService = {
  async getMapLocations(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await request(`/map/locations${qs ? `?${qs}` : ''}`);
    if (Array.isArray(res)) return res;
    if (res?.locations) return res.locations;
    return [];
  },

  async addMapLocation(data) {
    return request('/map/locations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getNearbyRecycling(lat, lon, radiusKm = 15) {
    const res = await request(
      `/map/nearby?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&radiusKm=${encodeURIComponent(radiusKm)}`
    );
    return Array.isArray(res?.locations) ? res.locations : [];
  },

  async geocodePlace(queryText) {
    const res = await request(`/map/geocode?q=${encodeURIComponent(queryText)}`);
    return res?.result || null;
  },

  async geolocateByIp() {
    const res = await request('/map/geolocate');
    return res?.location || null;
  },

  async getEnvironmentalData(coords = null) {
    const qs = Array.isArray(coords) && coords.length === 2
      ? `?lat=${encodeURIComponent(coords[0])}&lon=${encodeURIComponent(coords[1])}`
      : '';
    const res = await request(`/map/environmental${qs}`);
    if (Array.isArray(res)) return res;
    if (res?.data) return res.data;
    return [];
  },

  async getOrganizations() {
    const res = await request('/map/organizations');
    if (Array.isArray(res)) return res;
    if (res?.organizations) return res.organizations;
    return [];
  },
};

export default mapService;
