/**
 * Eco Map & Environmental Locations Service
 * Handles map bins, verified recycling depots, city AQI data, and NGOs.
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

  async getEnvironmentalData() {
    const res = await request('/map/environmental');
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
