'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SetupResult {
  organization: string;
  status: string;
  store?: string | null;
  configId?: string;
  stores?: string[];
}

export default function SetupPaymentConfigsPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    results?: SetupResult[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSetup = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/admin/setup-payment-configs');
      const data = await response.json();

      if (response.ok) {
        setResult(data);
      } else {
        setError(data.error || 'Setup failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-10">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Setup Payment Configurations</CardTitle>
          <CardDescription>
            Create SSLCommerz payment configurations for all organizations/stores
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={handleSetup} 
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Setting up...' : 'Setup Payment Configs for All Stores'}
          </Button>

          {error && (
            <div className="p-4 border border-red-500 bg-red-50 rounded-md">
              <p className="text-sm text-red-700"><strong>Error:</strong> {error}</p>
            </div>
          )}

          {result && (
            <div className="p-4 border border-green-500 bg-green-50 rounded-md space-y-3">
              <p className="text-sm font-medium text-green-900">
                ✅ {result.message}
              </p>
              
              {result.results && result.results.length > 0 && (
                <div className="space-y-2">
                  {result.results.map((r, i) => (
                    <div key={i} className="text-sm">
                      <strong>{r.organization}:</strong> {r.status}
                      {r.stores && r.stores.length > 0 && (
                        <span className="text-gray-600"> ({r.stores.join(', ')})</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
