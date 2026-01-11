/**
 * Locations Client Component
 * Tree view with detail panel
 */

'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconPlus } from '@tabler/icons-react';

interface Location {
  id: string;
  code: string;
  zone?: string | null;
  aisle?: string | null;
  bin?: string | null;
  storageCondition?: string | null;
  warehouse: {
    id: string;
    code: string;
    name: string;
  };
  _count?: {
    stockBalances: number;
  };
}

interface LocationsClientProps {
  initialData: {
    data: Location[];
  };
}

export function LocationsClient({ initialData }: LocationsClientProps) {
  const [locations] = React.useState(initialData.data);

  // Group by warehouse
  const byWarehouse = locations.reduce((acc, loc) => {
    const key = loc.warehouse.id;
    if (!acc[key]) {
      acc[key] = { warehouse: loc.warehouse, locations: [] };
    }
    acc[key].locations.push(loc);
    return acc;
  }, {} as Record<string, { warehouse: Location['warehouse']; locations: Location[] }>);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Locations</h2>
          <p className="text-muted-foreground">Browse warehouse locations by zone, aisle, and bin</p>
        </div>
        <Button>
          <IconPlus className="mr-2 h-4 w-4" />
          Add Location
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Object.values(byWarehouse).map(({ warehouse, locations }) => (
          <Card key={warehouse.id}>
            <CardHeader>
              <CardTitle>{warehouse.name}</CardTitle>
              <CardDescription>{warehouse.code}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {locations.slice(0, 5).map((loc) => (
                  <div key={loc.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono">{loc.code}</span>
                    <div className="flex items-center gap-2">
                      {loc.zone && <Badge variant="outline" className="text-xs">{loc.zone}</Badge>}
                      {loc._count && loc._count.stockBalances > 0 && (
                        <Badge variant="secondary" className="text-xs">{loc._count.stockBalances}</Badge>
                      )}
                    </div>
                  </div>
                ))}
                {locations.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    +{locations.length - 5} more locations
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {Object.keys(byWarehouse).length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">No locations found</p>
            <Button className="mt-4">
              <IconPlus className="mr-2 h-4 w-4" />
              Add Location
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
