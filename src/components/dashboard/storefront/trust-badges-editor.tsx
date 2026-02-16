"use client";

/**
 * Trust Badges Editor Component
 * 
 * Editor for customizing trust badges on the storefront.
 */

import { createId } from "@paralleldrive/cuid2";
import type { TrustBadgesSection, TrustBadge, TrustBadgeIcon } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2 } from "lucide-react";
import { trustBadgeIconOptions } from "@/components/storefront/trust-badges";

interface TrustBadgesEditorProps {
  trustBadges: TrustBadgesSection;
  onTrustBadgesChange: (trustBadges: TrustBadgesSection) => void;
}

export function TrustBadgesEditor({
  trustBadges,
  onTrustBadgesChange,
}: TrustBadgesEditorProps) {
  const updateBadge = (id: string, updates: Partial<TrustBadge>) => {
    onTrustBadgesChange({
      ...trustBadges,
      badges: trustBadges.badges.map((badge) =>
        badge.id === id ? { ...badge, ...updates } : badge
      ),
    });
  };

  const addBadge = () => {
    if (trustBadges.badges.length >= 6) return;
    
    const newBadge: TrustBadge = {
      id: createId(),
      enabled: true,
      icon: "star",
      title: "New Badge",
      description: "Badge description",
    };
    
    onTrustBadgesChange({
      ...trustBadges,
      badges: [...trustBadges.badges, newBadge],
    });
  };

  const removeBadge = (id: string) => {
    onTrustBadgesChange({
      ...trustBadges,
      badges: trustBadges.badges.filter((badge) => badge.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Enable Toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Trust Badges</Label>
          <p className="text-sm text-muted-foreground">
            Show trust badges to build customer confidence
          </p>
        </div>
        <Switch
          checked={trustBadges.enabled}
          onCheckedChange={(enabled) =>
            onTrustBadgesChange({ ...trustBadges, enabled })
          }
        />
      </div>

      {trustBadges.enabled && (
        <>
          <Separator />

          {/* Badges List */}
          <div className="space-y-4">
            {trustBadges.badges.map((badge, index) => (
              <div
                key={badge.id}
                className="p-4 border rounded-lg space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Badge {index + 1}</h4>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={badge.enabled}
                      onCheckedChange={(enabled) =>
                        updateBadge(badge.id, { enabled })
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeBadge(badge.id)}
                      disabled={trustBadges.badges.length <= 1}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`badge-icon-${badge.id}`}>Icon</Label>
                    <Select
                      value={badge.icon}
                      onValueChange={(value) =>
                        updateBadge(badge.id, { icon: value as TrustBadgeIcon })
                      }
                    >
                      <SelectTrigger id={`badge-icon-${badge.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {trustBadgeIconOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`badge-title-${badge.id}`}>Title</Label>
                    <Input
                      id={`badge-title-${badge.id}`}
                      value={badge.title}
                      onChange={(e) =>
                        updateBadge(badge.id, { title: e.target.value })
                      }
                      placeholder="Free Shipping"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`badge-desc-${badge.id}`}>Description</Label>
                    <Input
                      id={`badge-desc-${badge.id}`}
                      value={badge.description}
                      onChange={(e) =>
                        updateBadge(badge.id, { description: e.target.value })
                      }
                      placeholder="On orders over ৳5,000"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add Badge Button */}
          {trustBadges.badges.length < 6 && (
            <Button
              variant="outline"
              onClick={addBadge}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Trust Badge
            </Button>
          )}

          {trustBadges.badges.length >= 6 && (
            <p className="text-sm text-muted-foreground text-center">
              Maximum of 6 trust badges allowed
            </p>
          )}
        </>
      )}
    </div>
  );
}
