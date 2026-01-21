"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface MenSizeGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHIRT_SIZES = [
  { size: "XS", chest: '33-35"', waist: '27-29"', hips: '33-35"' },
  { size: "S", chest: '35-37"', waist: '29-31"', hips: '35-37"' },
  { size: "M", chest: '37-39"', waist: '31-33"', hips: '37-39"' },
  { size: "L", chest: '39-42"', waist: '33-36"', hips: '39-42"' },
  { size: "XL", chest: '42-45"', waist: '36-40"', hips: '42-45"' },
  { size: "XXL", chest: '45-48"', waist: '40-44"', hips: '45-48"' },
];

const PANTS_SIZES = [
  { size: "28", waist: '28"', inseam: '30-32"', hips: '34-36"' },
  { size: "30", waist: '30"', inseam: '30-34"', hips: '36-38"' },
  { size: "32", waist: '32"', inseam: '30-34"', hips: '38-40"' },
  { size: "34", waist: '34"', inseam: '30-34"', hips: '40-42"' },
  { size: "36", waist: '36"', inseam: '30-34"', hips: '42-44"' },
  { size: "38", waist: '38"', inseam: '30-34"', hips: '44-46"' },
];

/**
 * Size Guide Modal Component
 * Features: size chart tables, fit recommendations, keyboard accessible
 */
export function MenSizeGuide({ isOpen, onClose }: MenSizeGuideProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Men&apos;s Size Guide</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Tabs defaultValue="shirts" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="shirts">Shirts & Tops</TabsTrigger>
              <TabsTrigger value="pants">Pants & Bottoms</TabsTrigger>
            </TabsList>

            <TabsContent value="shirts" className="space-y-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-semibold">Size</TableHead>
                      <TableHead className="font-semibold">Chest</TableHead>
                      <TableHead className="font-semibold">Waist</TableHead>
                      <TableHead className="font-semibold">Hips</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {SHIRT_SIZES.map((row) => (
                      <TableRow key={row.size}>
                        <TableCell className="font-medium">{row.size}</TableCell>
                        <TableCell>{row.chest}</TableCell>
                        <TableCell>{row.waist}</TableCell>
                        <TableCell>{row.hips}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="bg-muted p-4 rounded-lg space-y-2">
                <h4 className="font-semibold text-sm">Fit Recommendations</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Measurements are in inches</li>
                  <li>• For a relaxed fit, size up</li>
                  <li>• For a tailored fit, choose your exact size</li>
                  <li>• If between sizes, we recommend sizing up</li>
                </ul>
              </div>
            </TabsContent>

            <TabsContent value="pants" className="space-y-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-semibold">Size</TableHead>
                      <TableHead className="font-semibold">Waist</TableHead>
                      <TableHead className="font-semibold">Inseam</TableHead>
                      <TableHead className="font-semibold">Hips</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {PANTS_SIZES.map((row) => (
                      <TableRow key={row.size}>
                        <TableCell className="font-medium">{row.size}</TableCell>
                        <TableCell>{row.waist}</TableCell>
                        <TableCell>{row.inseam}</TableCell>
                        <TableCell>{row.hips}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="bg-muted p-4 rounded-lg space-y-2">
                <h4 className="font-semibold text-sm">Fit Recommendations</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Measurements are in inches</li>
                  <li>• Inseam can be tailored for perfect length</li>
                  <li>• For a modern fit, choose your exact waist size</li>
                  <li>• Consider trying our slim or relaxed fit options</li>
                </ul>
              </div>
            </TabsContent>
          </Tabs>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-3">How to Measure</h4>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div>
                <strong className="text-foreground">Chest:</strong> Measure around the fullest part of your chest, keeping the tape level under your arms.
              </div>
              <div>
                <strong className="text-foreground">Waist:</strong> Measure around your natural waistline, keeping the tape comfortably loose.
              </div>
              <div>
                <strong className="text-foreground">Hips:</strong> Measure around the fullest part of your hips and buttocks.
              </div>
              <div>
                <strong className="text-foreground">Inseam:</strong> Measure from the crotch to the bottom of your ankle.
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={onClose}>Got it, thanks!</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
