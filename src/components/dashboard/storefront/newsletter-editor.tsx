"use client";

/**
 * Newsletter Editor Component
 * 
 * Editor for customizing the storefront newsletter section.
 */

import type { NewsletterSection } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

interface NewsletterEditorProps {
  newsletter: NewsletterSection;
  onNewsletterChange: (newsletter: NewsletterSection) => void;
}

export function NewsletterEditor({ newsletter, onNewsletterChange }: NewsletterEditorProps) {
  const updateNewsletter = (updates: Partial<NewsletterSection>) => {
    onNewsletterChange({ ...newsletter, ...updates });
  };

  return (
    <div className="space-y-6">
      {/* Enable Toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Newsletter Section</Label>
          <p className="text-sm text-muted-foreground">
            Show email signup section on your storefront
          </p>
        </div>
        <Switch
          checked={newsletter.enabled}
          onCheckedChange={(enabled) => updateNewsletter({ enabled })}
        />
      </div>

      {newsletter.enabled && (
        <>
          <Separator />

          {/* Content Settings */}
          <div className="space-y-4">
            <h4 className="font-medium">Content</h4>
            
            <div className="space-y-2">
              <Label htmlFor="newsletterTitle">Title</Label>
              <Input
                id="newsletterTitle"
                value={newsletter.title}
                onChange={(e) => updateNewsletter({ title: e.target.value })}
                placeholder="Stay Updated"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newsletterSubtitle">Subtitle</Label>
              <Textarea
                id="newsletterSubtitle"
                value={newsletter.subtitle || ""}
                onChange={(e) => updateNewsletter({ subtitle: e.target.value })}
                placeholder="Subscribe to our newsletter for exclusive deals and updates"
                rows={2}
              />
            </div>
          </div>

          <Separator />

          {/* Form Settings */}
          <div className="space-y-4">
            <h4 className="font-medium">Form Settings</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="newsletterPlaceholder">Input Placeholder</Label>
                <Input
                  id="newsletterPlaceholder"
                  value={newsletter.placeholder}
                  onChange={(e) => updateNewsletter({ placeholder: e.target.value })}
                  placeholder="Enter your email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newsletterButton">Button Text</Label>
                <Input
                  id="newsletterButton"
                  value={newsletter.buttonText}
                  onChange={(e) => updateNewsletter({ buttonText: e.target.value })}
                  placeholder="Subscribe"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newsletterSuccess">Success Message</Label>
              <Input
                id="newsletterSuccess"
                value={newsletter.successMessage}
                onChange={(e) => updateNewsletter({ successMessage: e.target.value })}
                placeholder="Thanks for subscribing!"
              />
            </div>
          </div>

          <Separator />

          {/* Display Settings */}
          <div className="space-y-4">
            <h4 className="font-medium">Display Settings</h4>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Show Icon</Label>
                <p className="text-sm text-muted-foreground">
                  Display mail icon above the title
                </p>
              </div>
              <Switch
                checked={newsletter.showIcon ?? true}
                onCheckedChange={(showIcon) => updateNewsletter({ showIcon })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newsletterBgColor">Background Color (optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="newsletterBgColor"
                  type="color"
                  value={newsletter.backgroundColor || "#f3f4f6"}
                  onChange={(e) => updateNewsletter({ backgroundColor: e.target.value })}
                  className="w-16 h-10 p-1"
                />
                <Input
                  value={newsletter.backgroundColor || ""}
                  onChange={(e) => updateNewsletter({ backgroundColor: e.target.value })}
                  placeholder="Leave empty for default gradient"
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Leave empty to use the default gradient background
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
