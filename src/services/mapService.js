/**
 * Eco Map & Environmental Locations Service
 * Handles map bins, verified recycling depots, live Open-Meteo city AQI data, and NGOs.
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
