import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import MapPage from '../pages/MapPage';
import { mapService } from '../services';

vi.mock('leaflet', () => ({
  default: {
    Icon: { Default: { prototype: {}, mergeOptions: vi.fn() } },
    divIcon: vi.fn(() => ({})),
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => null,
  Marker: ({ children }) => <div>{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  Circle: () => null,
  useMap: () => ({ flyTo: vi.fn(), setView: vi.fn() }),
}));

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    addToast: vi.fn(),
    openThread: vi.fn(),
    navigate: vi.fn(),
  }),
}));

describe('MapPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(mapService, 'getOrganizations').mockResolvedValue([
      {
        id: 1,
        type: 'ngo',
        name: 'Clean Campus NGO',
        city: 'Chandigarh',
        state: 'Chandigarh',
        coordinates: [30.7333, 76.7794],
        icon: 'leaf',
        services: ['E-Waste'],
      },
    ]);
    vi.spyOn(mapService, 'getEnvironmentalData').mockResolvedValue([
      {
        id: 1,
        city: 'Chandigarh',
        coordinates: [30.7333, 76.7794],
        aqi: 62,
        aqiSeverity: 'low',
        aqiLabel: 'Moderate',
        wasteLabel: 'Dry & Wet',
        greenCoverPct: 40,
        note: 'Good air quality',
      },
    ]);
    vi.spyOn(mapService, 'getMapLocations').mockResolvedValue([
      {
        id: 'rec_1',
        name: 'Main Gate Recycling Hub',
        lat: 30.7333,
        lon: 76.7794,
        type: 'campus',
        note: 'Plastic & Paper',
        hours: '9 AM - 6 PM',
        source: 'Campus',
      },
    ]);
    vi.spyOn(mapService, 'geolocateByIp').mockResolvedValue(null);
  });

  it('TC10: renders Eco Map, loads organizations, AQI cities, and recycling centers', async () => {
    render(<MapPage />);

    expect(screen.getByTestId('leaflet-map')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /eco map/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText('Clean Campus NGO').length).toBeGreaterThan(0);
    });
    expect(mapService.getMapLocations).toHaveBeenCalled();
    expect(mapService.getEnvironmentalData).toHaveBeenCalled();
  });
});
