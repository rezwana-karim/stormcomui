"use client";

/**
 * Footer Editor Component
 * 
 * Editor for customizing the storefront footer section.
 */

import { useState } from "react";
import type { FooterConfig, FooterLinkGroup, FooterLink } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Plus, Trash2, Link as LinkIcon, Facebook, Twitter, Instagram, Youtube, Linkedin } from "lucide-react";
import { createId } from "@paralleldrive/cuid2";

interface FooterEditorProps {
  footer: FooterConfig;
  onFooterChange: (footer: FooterConfig) => void;
}

function createLinkGroup(): FooterLinkGroup {
  return {
    id: createId(),
    title: '',
    links: [],
  };
}

function createLink(): FooterLink {
  return {
    id: createId(),
    text: '',
    url: '',
  };
}

function LinkGroupForm({ 
  group, 
  onSave, 
  onCancel 
}: { 
  group: FooterLinkGroup; 
  onSave: (group: FooterLinkGroup) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState(group);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const addLink = () => {
    setFormData({
      ...formData,
      links: [...formData.links, createLink()],
    });
  };

  const updateLink = (index: number, updates: Partial<FooterLink>) => {
    const links = [...formData.links];
    links[index] = { ...links[index], ...updates };
    setFormData({ ...formData, links });
  };

  const removeLink = (index: number) => {
    setFormData({
      ...formData,
      links: formData.links.filter((_, i) => i !== index),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="groupTitle">Group Title *</Label>
        <Input
          id="groupTitle"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Quick Links"
          required
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Links ({formData.links.length})</Label>
          <Button 
            type="button" 
            variant="outline" 
            size="sm" 
            onClick={addLink}
            disabled={formData.links.length >= 10}
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Link
          </Button>
        </div>

        {formData.links.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No links added yet. Click &quot;Add Link&quot; to add one.
          </p>
        ) : (
          <div className="space-y-2">
            {formData.links.map((link, index) => (
              <div key={link.id} className="flex items-center gap-2">
                <Input
                  value={link.text}
                  onChange={(e) => updateLink(index, { text: e.target.value })}
                  placeholder="Link text"
                  className="flex-1"
                />
                <Input
                  value={link.url}
                  onChange={(e) => updateLink(index, { url: e.target.value })}
                  placeholder="/page or https://..."
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeLink(index)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save Group</Button>
      </DialogFooter>
    </form>
  );
}

export function FooterEditor({ footer, onFooterChange }: FooterEditorProps) {
  const [editingGroup, setEditingGroup] = useState<FooterLinkGroup | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const updateFooter = (updates: Partial<FooterConfig>) => {
    onFooterChange({ ...footer, ...updates });
  };

  const updateSocialLink = (platform: keyof NonNullable<FooterConfig['socialLinks']>, value: string) => {
    updateFooter({
      socialLinks: {
        ...footer.socialLinks,
        [platform]: value || undefined,
      },
    });
  };

  const addLinkGroup = () => {
    const newGroup = createLinkGroup();
    setEditingGroup(newGroup);
    setIsDialogOpen(true);
  };

  const editLinkGroup = (group: FooterLinkGroup) => {
    setEditingGroup(group);
    setIsDialogOpen(true);
  };

  const saveLinkGroup = (group: FooterLinkGroup) => {
    const existingIndex = footer.customLinkGroups.findIndex(g => g.id === group.id);
    
    if (existingIndex >= 0) {
      const updated = [...footer.customLinkGroups];
      updated[existingIndex] = group;
      updateFooter({ customLinkGroups: updated });
    } else {
      updateFooter({ customLinkGroups: [...footer.customLinkGroups, group] });
    }
    
    setIsDialogOpen(false);
    setEditingGroup(null);
  };

  const removeLinkGroup = (id: string) => {
    updateFooter({
      customLinkGroups: footer.customLinkGroups.filter(g => g.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Display Settings */}
      <div className="space-y-4">
        <h4 className="font-medium">Display Settings</h4>
        
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Show Store Description</Label>
            <p className="text-sm text-muted-foreground">
              Display your store description in the footer
            </p>
          </div>
          <Switch
            checked={footer.showDescription}
            onCheckedChange={(showDescription) => updateFooter({ showDescription })}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Show Contact Information</Label>
            <p className="text-sm text-muted-foreground">
              Display email, phone, and address
            </p>
          </div>
          <Switch
            checked={footer.showContact}
            onCheckedChange={(showContact) => updateFooter({ showContact })}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Show &quot;Powered By StormCom&quot;</Label>
            <p className="text-sm text-muted-foreground">
              Display platform attribution
            </p>
          </div>
          <Switch
            checked={footer.showPoweredBy}
            onCheckedChange={(showPoweredBy) => updateFooter({ showPoweredBy })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="copyrightText">Custom Copyright Text (optional)</Label>
          <Input
            id="copyrightText"
            value={footer.copyrightText || ""}
            onChange={(e) => updateFooter({ copyrightText: e.target.value })}
            placeholder="© 2024 Your Store. All rights reserved."
          />
          <p className="text-xs text-muted-foreground">
            Leave empty to use default copyright text
          </p>
        </div>
      </div>

      <Separator />

      {/* Social Links */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">Social Links</h4>
          <Switch
            checked={footer.showSocialLinks}
            onCheckedChange={(showSocialLinks) => updateFooter({ showSocialLinks })}
          />
        </div>

        {footer.showSocialLinks && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="facebookUrl" className="flex items-center gap-2">
                <Facebook className="h-4 w-4" />
                Facebook
              </Label>
              <Input
                id="facebookUrl"
                type="url"
                value={footer.socialLinks?.facebook || ""}
                onChange={(e) => updateSocialLink('facebook', e.target.value)}
                placeholder="https://facebook.com/yourpage"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="twitterUrl" className="flex items-center gap-2">
                <Twitter className="h-4 w-4" />
                Twitter/X
              </Label>
              <Input
                id="twitterUrl"
                type="url"
                value={footer.socialLinks?.twitter || ""}
                onChange={(e) => updateSocialLink('twitter', e.target.value)}
                placeholder="https://twitter.com/yourhandle"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="instagramUrl" className="flex items-center gap-2">
                <Instagram className="h-4 w-4" />
                Instagram
              </Label>
              <Input
                id="instagramUrl"
                type="url"
                value={footer.socialLinks?.instagram || ""}
                onChange={(e) => updateSocialLink('instagram', e.target.value)}
                placeholder="https://instagram.com/yourhandle"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="youtubeUrl" className="flex items-center gap-2">
                <Youtube className="h-4 w-4" />
                YouTube
              </Label>
              <Input
                id="youtubeUrl"
                type="url"
                value={footer.socialLinks?.youtube || ""}
                onChange={(e) => updateSocialLink('youtube', e.target.value)}
                placeholder="https://youtube.com/yourchannel"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="linkedinUrl" className="flex items-center gap-2">
                <Linkedin className="h-4 w-4" />
                LinkedIn
              </Label>
              <Input
                id="linkedinUrl"
                type="url"
                value={footer.socialLinks?.linkedin || ""}
                onChange={(e) => updateSocialLink('linkedin', e.target.value)}
                placeholder="https://linkedin.com/company/yourcompany"
              />
            </div>
          </div>
        )}
      </div>

      <Separator />

      {/* Custom Link Groups */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">Custom Link Groups ({footer.customLinkGroups.length}/4)</h4>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                size="sm" 
                onClick={addLinkGroup}
                disabled={footer.customLinkGroups.length >= 4}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Group
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingGroup?.title ? "Edit Link Group" : "Add Link Group"}
                </DialogTitle>
                <DialogDescription>
                  Create a group of links to display in your footer
                </DialogDescription>
              </DialogHeader>
              {editingGroup && (
                <LinkGroupForm
                  group={editingGroup}
                  onSave={saveLinkGroup}
                  onCancel={() => {
                    setIsDialogOpen(false);
                    setEditingGroup(null);
                  }}
                />
              )}
            </DialogContent>
          </Dialog>
        </div>

        {footer.customLinkGroups.length === 0 ? (
          <div className="text-center py-8 bg-muted/50 rounded-lg border-2 border-dashed">
            <LinkIcon className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">No custom link groups yet</p>
            <Button variant="outline" size="sm" onClick={addLinkGroup}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Group
            </Button>
          </div>
        ) : (
          <Accordion type="multiple" className="w-full">
            {footer.customLinkGroups.map((group) => (
              <AccordionItem key={group.id} value={group.id}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center justify-between flex-1 mr-4">
                    <span>{group.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {group.links.length} links
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <Card>
                    <CardContent className="p-4">
                      {group.links.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-2">
                          No links in this group
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {group.links.map((link) => (
                            <li key={link.id} className="flex items-center gap-2 text-sm">
                              <LinkIcon className="h-3 w-3 text-muted-foreground" />
                              <span>{link.text}</span>
                              <span className="text-muted-foreground">→</span>
                              <span className="text-muted-foreground truncate">{link.url}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => editLinkGroup(group)}
                        >
                          Edit Group
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeLinkGroup(group.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2 text-destructive" />
                          Delete
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
    </div>
  );
}
