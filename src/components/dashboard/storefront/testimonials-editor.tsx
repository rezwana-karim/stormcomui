"use client";

/**
 * Testimonials Editor Component
 * 
 * Editor for managing customer testimonials section.
 */

import { useState } from "react";
import type { TestimonialsSection, Testimonial } from "@/lib/storefront/types";
import { createTestimonial } from "@/lib/storefront/defaults";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, Star, GripVertical, Pencil } from "lucide-react";

interface TestimonialsEditorProps {
  testimonials: TestimonialsSection;
  onTestimonialsChange: (testimonials: TestimonialsSection) => void;
}

function StarRatingInput({ rating, onChange }: { rating: number; onChange: (rating: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="p-0.5 hover:scale-110 transition-transform"
        >
          <Star
            className={`h-5 w-5 ${
              star <= rating 
                ? "fill-amber-400 text-amber-400" 
                : "fill-muted text-muted"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function TestimonialForm({ 
  testimonial, 
  onSave, 
  onCancel 
}: { 
  testimonial: Testimonial; 
  onSave: (testimonial: Testimonial) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState(testimonial);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="testimonialName">Customer Name *</Label>
          <Input
            id="testimonialName"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="John Doe"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="testimonialRole">Role (optional)</Label>
          <Input
            id="testimonialRole"
            value={formData.role || ""}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            placeholder="CEO"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="testimonialCompany">Company (optional)</Label>
          <Input
            id="testimonialCompany"
            value={formData.company || ""}
            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            placeholder="Acme Inc."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="testimonialAvatar">Avatar URL (optional)</Label>
          <Input
            id="testimonialAvatar"
            type="url"
            value={formData.avatar || ""}
            onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
            placeholder="https://example.com/avatar.jpg"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="testimonialContent">Testimonial Content *</Label>
        <Textarea
          id="testimonialContent"
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="This product has been amazing for our business..."
          rows={4}
          required
        />
      </div>

      <div className="space-y-2">
        <Label>Rating</Label>
        <StarRatingInput 
          rating={formData.rating} 
          onChange={(rating) => setFormData({ ...formData, rating })} 
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save Testimonial</Button>
      </DialogFooter>
    </form>
  );
}

export function TestimonialsEditor({ testimonials, onTestimonialsChange }: TestimonialsEditorProps) {
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const updateTestimonials = (updates: Partial<TestimonialsSection>) => {
    onTestimonialsChange({ ...testimonials, ...updates });
  };

  const addTestimonial = () => {
    const newTestimonial = createTestimonial();
    setEditingTestimonial(newTestimonial);
    setIsDialogOpen(true);
  };

  const editTestimonial = (testimonial: Testimonial) => {
    setEditingTestimonial(testimonial);
    setIsDialogOpen(true);
  };

  const saveTestimonial = (testimonial: Testimonial) => {
    const existingIndex = testimonials.testimonials.findIndex(t => t.id === testimonial.id);
    
    if (existingIndex >= 0) {
      // Update existing
      const updated = [...testimonials.testimonials];
      updated[existingIndex] = testimonial;
      updateTestimonials({ testimonials: updated });
    } else {
      // Add new
      updateTestimonials({ testimonials: [...testimonials.testimonials, testimonial] });
    }
    
    setIsDialogOpen(false);
    setEditingTestimonial(null);
  };

  const removeTestimonial = (id: string) => {
    updateTestimonials({
      testimonials: testimonials.testimonials.filter(t => t.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Enable Toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Testimonials Section</Label>
          <p className="text-sm text-muted-foreground">
            Show customer testimonials on your storefront
          </p>
        </div>
        <Switch
          checked={testimonials.enabled}
          onCheckedChange={(enabled) => updateTestimonials({ enabled })}
        />
      </div>

      {testimonials.enabled && (
        <>
          <Separator />

          {/* Section Settings */}
          <div className="space-y-4">
            <h4 className="font-medium">Section Settings</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="testimonialsTitle">Section Title</Label>
                <Input
                  id="testimonialsTitle"
                  value={testimonials.title}
                  onChange={(e) => updateTestimonials({ title: e.target.value })}
                  placeholder="What Our Customers Say"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="testimonialsStyle">Display Style</Label>
                <Select
                  value={testimonials.displayStyle}
                  onValueChange={(value) =>
                    updateTestimonials({ displayStyle: value as 'carousel' | 'grid' })
                  }
                >
                  <SelectTrigger id="testimonialsStyle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="carousel">Carousel</SelectItem>
                    <SelectItem value="grid">Grid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="testimonialsSubtitle">Subtitle (optional)</Label>
              <Input
                id="testimonialsSubtitle"
                value={testimonials.subtitle || ""}
                onChange={(e) => updateTestimonials({ subtitle: e.target.value })}
                placeholder="Real reviews from real customers"
              />
            </div>

            {testimonials.displayStyle === 'carousel' && (
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-play</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically rotate testimonials
                  </p>
                </div>
                <Switch
                  checked={testimonials.autoplay ?? true}
                  onCheckedChange={(autoplay) => updateTestimonials({ autoplay })}
                />
              </div>
            )}
          </div>

          <Separator />

          {/* Testimonials List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Testimonials ({testimonials.testimonials.length})</h4>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    size="sm" 
                    onClick={addTestimonial}
                    disabled={testimonials.testimonials.length >= 10}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Testimonial
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>
                      {editingTestimonial?.id && testimonials.testimonials.some(t => t.id === editingTestimonial.id) 
                        ? "Edit Testimonial" 
                        : "Add Testimonial"}
                    </DialogTitle>
                    <DialogDescription>
                      Add a customer testimonial to showcase on your storefront
                    </DialogDescription>
                  </DialogHeader>
                  {editingTestimonial && (
                    <TestimonialForm
                      testimonial={editingTestimonial}
                      onSave={saveTestimonial}
                      onCancel={() => {
                        setIsDialogOpen(false);
                        setEditingTestimonial(null);
                      }}
                    />
                  )}
                </DialogContent>
              </Dialog>
            </div>

            {testimonials.testimonials.length === 0 ? (
              <div className="text-center py-8 bg-muted/50 rounded-lg border-2 border-dashed">
                <p className="text-muted-foreground mb-4">No testimonials added yet</p>
                <Button variant="outline" size="sm" onClick={addTestimonial}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Testimonial
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {testimonials.testimonials.map((testimonial) => (
                  <Card key={testimonial.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="text-muted-foreground cursor-move">
                          <GripVertical className="h-5 w-5" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{testimonial.name}</span>
                            {testimonial.role && (
                              <span className="text-sm text-muted-foreground">
                                {testimonial.role}
                                {testimonial.company && ` at ${testimonial.company}`}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                            &ldquo;{testimonial.content}&rdquo;
                          </p>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3 w-3 ${
                                  star <= testimonial.rating 
                                    ? "fill-amber-400 text-amber-400" 
                                    : "fill-muted text-muted"
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => editTestimonial(testimonial)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeTestimonial(testimonial.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
