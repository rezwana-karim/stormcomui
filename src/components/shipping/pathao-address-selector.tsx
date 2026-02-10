'use client';

import { useState, useEffect, useCallback } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { IconMapPin, IconAlertCircle } from '@tabler/icons-react';

interface PathaoCity {
  city_id: number;
  city_name: string;
}

interface PathaoZone {
  zone_id: number;
  zone_name: string;
}

interface PathaoArea {
  area_id: number;
  area_name: string;
}

interface PathaoAddressValue {
  cityId: number | null;
  cityName: string;
  zoneId: number | null;
  zoneName: string;
  areaId: number | null;
  areaName: string;
}

interface PathaoAddressSelectorProps {
  storeId?: string;
  organizationId?: string;
  value?: PathaoAddressValue;
  onChange: (value: PathaoAddressValue) => void;
  disabled?: boolean;
  required?: boolean;
  showEstimate?: boolean;
}

export function PathaoAddressSelector({
  storeId,
  organizationId,
  value,
  onChange,
  disabled = false,
  required = false,
  showEstimate: _showEstimate = false,
}: PathaoAddressSelectorProps) {
  const [cities, setCities] = useState<PathaoCity[]>([]);
  const [zones, setZones] = useState<PathaoZone[]>([]);
  const [areas, setAreas] = useState<PathaoArea[]>([]);
  
  const [loadingCities, setLoadingCities] = useState(true);
  const [loadingZones, setLoadingZones] = useState(false);
  const [loadingAreas, setLoadingAreas] = useState(false);
  
  const [error, setError] = useState<string | null>(null);

  // Build query params for API calls
  const getQueryParams = useCallback(() => {
    const params = new URLSearchParams();
    if (storeId) params.set('storeId', storeId);
    if (organizationId) params.set('organizationId', organizationId);
    return params.toString();
  }, [storeId, organizationId]);

  // Memoize fetchCities to prevent infinite re-renders
  const fetchCities = useCallback(async () => {
    setLoadingCities(true);
    setError(null);
    try {
      const res = await fetch(`/api/shipping/pathao/cities?${getQueryParams()}`);
      if (res.ok) {
        const data = await res.json();
        setCities(data.cities || []);
      } else {
        const errorData = await res.json();
        setError(errorData.error || 'Failed to load cities');
      }
    } catch (_err) {
      setError('Network error loading cities');
    } finally {
      setLoadingCities(false);
    }
  }, [getQueryParams]);

  // Fetch cities on mount
  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  const fetchZones = useCallback(async (cityId: number) => {
    setLoadingZones(true);
    setZones([]);
    setAreas([]);
    try {
      const res = await fetch(`/api/shipping/pathao/zones/${cityId}?${getQueryParams()}`);
      if (res.ok) {
        const data = await res.json();
        setZones(data.zones || []);
      }
    } catch (err) {
      console.error('Failed to load zones:', err);
    } finally {
      setLoadingZones(false);
    }
  }, [getQueryParams]);

  const fetchAreas = useCallback(async (zoneId: number) => {
    setLoadingAreas(true);
    setAreas([]);
    try {
      const res = await fetch(`/api/shipping/pathao/areas/${zoneId}?${getQueryParams()}`);
      if (res.ok) {
        const data = await res.json();
        setAreas(data.areas || []);
      }
    } catch (err) {
      console.error('Failed to load areas:', err);
    } finally {
      setLoadingAreas(false);
    }
  }, [getQueryParams]);

  const handleCityChange = (cityId: string) => {
    const city = cities.find(c => c.city_id.toString() === cityId);
    if (city) {
      onChange({
        cityId: city.city_id,
        cityName: city.city_name,
        zoneId: null,
        zoneName: '',
        areaId: null,
        areaName: '',
      });
      fetchZones(city.city_id);
    }
  };

  const handleZoneChange = (zoneId: string) => {
    const zone = zones.find(z => z.zone_id.toString() === zoneId);
    if (zone && value) {
      onChange({
        ...value,
        zoneId: zone.zone_id,
        zoneName: zone.zone_name,
        areaId: null,
        areaName: '',
      });
      fetchAreas(zone.zone_id);
    }
  };

  const handleAreaChange = (areaId: string) => {
    const area = areas.find(a => a.area_id.toString() === areaId);
    if (area && value) {
      onChange({
        ...value,
        areaId: area.area_id,
        areaName: area.area_name,
      });
    }
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <IconAlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <IconMapPin className="h-4 w-4" />
        Delivery Location (Pathao)
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* City Selector */}
        <div className="space-y-2">
          <Label htmlFor="pathao-city">
            City {required && <span className="text-destructive">*</span>}
          </Label>
          {loadingCities ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select
              value={value?.cityId?.toString() || ''}
              onValueChange={handleCityChange}
              disabled={disabled}
            >
              <SelectTrigger id="pathao-city">
                <SelectValue placeholder="Select city" />
              </SelectTrigger>
              <SelectContent>
                {cities.map((city) => (
                  <SelectItem key={city.city_id} value={city.city_id.toString()}>
                    {city.city_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Zone Selector */}
        <div className="space-y-2">
          <Label htmlFor="pathao-zone">
            Zone {required && <span className="text-destructive">*</span>}
          </Label>
          {loadingZones ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select
              value={value?.zoneId?.toString() || ''}
              onValueChange={handleZoneChange}
              disabled={disabled || !value?.cityId}
            >
              <SelectTrigger id="pathao-zone">
                <SelectValue placeholder={value?.cityId ? "Select zone" : "Select city first"} />
              </SelectTrigger>
              <SelectContent>
                {zones.map((zone) => (
                  <SelectItem key={zone.zone_id} value={zone.zone_id.toString()}>
                    {zone.zone_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Area Selector */}
        <div className="space-y-2">
          <Label htmlFor="pathao-area">
            Area {required && <span className="text-destructive">*</span>}
          </Label>
          {loadingAreas ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select
              value={value?.areaId?.toString() || ''}
              onValueChange={handleAreaChange}
              disabled={disabled || !value?.zoneId}
            >
              <SelectTrigger id="pathao-area">
                <SelectValue placeholder={value?.zoneId ? "Select area" : "Select zone first"} />
              </SelectTrigger>
              <SelectContent>
                {areas.map((area) => (
                  <SelectItem key={area.area_id} value={area.area_id.toString()}>
                    {area.area_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Selected Location Display */}
      {value?.cityId && value?.zoneId && value?.areaId && (
        <div className="text-sm text-muted-foreground bg-muted p-2 rounded">
          📍 {value.areaName}, {value.zoneName}, {value.cityName}
        </div>
      )}
    </div>
  );
}

export default PathaoAddressSelector;
