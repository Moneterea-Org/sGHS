"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { KYCFormData } from "./kyc-form-client";

interface BusinessPersonnelProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
}

const ID_TYPES = [
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's License" },
  { value: "VOTERS_ID", label: "Voter's ID" },
];

const SHAREHOLDER_TYPES = [
  { value: "Individual", label: "Individual" },
  { value: "Corporate", label: "Corporate" },
];

export function BusinessPersonnel({ formData, setFormData, errors }: BusinessPersonnelProps) {
  const [directorForm, setDirectorForm] = useState({ name: "", nationality: "", idType: "", idNumber: "", position: "" });
  const [shareholderForm, setShareholderForm] = useState({ name: "", ownership: "", type: "Individual" });
  const [directorDialogOpen, setDirectorDialogOpen] = useState(false);
  const [shareholderDialogOpen, setShareholderDialogOpen] = useState(false);

  const addDirector = () => {
    if (directorForm.name && directorForm.nationality && directorForm.idType && directorForm.idNumber) {
      setFormData({
        ...formData,
        directors: [...formData.directors, {
          name: directorForm.name,
          nationality: directorForm.nationality,
          idType: directorForm.idType,
          idNumber: directorForm.idNumber,
          position: directorForm.position,
        }],
      });
      setDirectorForm({ name: "", nationality: "", idType: "", idNumber: "", position: "" });
      setDirectorDialogOpen(false);
    }
  };

  const removeDirector = (index: number) => {
    setFormData({
      ...formData,
      directors: formData.directors.filter((_, i) => i !== index),
    });
  };

  const addShareholder = () => {
    if (shareholderForm.name && shareholderForm.ownership && shareholderForm.type) {
      setFormData({
        ...formData,
        shareholders: [...formData.shareholders, {
          name: shareholderForm.name,
          ownership: shareholderForm.ownership,
          type: shareholderForm.type,
        }],
      });
      setShareholderForm({ name: "", ownership: "", type: "Individual" });
      setShareholderDialogOpen(false);
    }
  };

  const removeShareholder = (index: number) => {
    setFormData({
      ...formData,
      shareholders: formData.shareholders.filter((_, i) => i !== index),
    });
  };


  return (
    <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
      <AccordionItem value="item-1">
        <AccordionTrigger className="text-lg font-semibold">Business Personnel</AccordionTrigger>
        <AccordionContent className="space-y-6 pt-2">
          <p className="text-sm text-muted-foreground mb-4">
            Please provide details for all directors, shareholders, and authorized signatories. You can add multiple entries for each category.
          </p>
        {/* Directors */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold">Directors</Label>
          
          {formData.directors.length > 0 && (
            <div className="space-y-2">
              {formData.directors.map((director, index) => (
                <div key={index} className="p-2 border rounded-md">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{director.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {director.nationality} • {director.idType} • {director.idNumber}
                        {director.position && ` • ${director.position}`}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDirector(index)}
                      className="h-6 w-6 p-0 ml-2 flex-shrink-0"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Button
            type="button"
            onClick={() => setDirectorDialogOpen(true)}
            variant="outline"
            className="w-full"
            size="sm"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Director
          </Button>

          {formData.directors.length === 0 && (
            <p className="text-xs text-muted-foreground italic">Click "Add Director" to add at least one director</p>
          )}
          {errors.directors && (
            <p className="text-xs text-destructive mt-2">At least one director is required</p>
          )}

          <Dialog open={directorDialogOpen} onOpenChange={setDirectorDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Director</DialogTitle>
                <DialogDescription>
                  Please provide the director's information. All fields marked with * are required.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="director-name">Name *</Label>
                    <Input
                      id="director-name"
                      placeholder="Enter name"
                      value={directorForm.name}
                      onChange={(e) => setDirectorForm({ ...directorForm, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="director-nationality">Nationality *</Label>
                    <Input
                      id="director-nationality"
                      placeholder="Enter nationality"
                      value={directorForm.nationality}
                      onChange={(e) => setDirectorForm({ ...directorForm, nationality: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 flex-1">
                    <Label htmlFor="director-id-type">ID Type *</Label>
                    <Select
                      value={directorForm.idType}
                      onValueChange={(value) => setDirectorForm({ ...directorForm, idType: value })}
                    >
                      <SelectTrigger id="director-id-type" className="w-full">
                        <SelectValue placeholder="Select ID type" />
                      </SelectTrigger>
                      <SelectContent>
                        {ID_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label htmlFor="director-id-number">ID Number *</Label>
                    <Input
                      id="director-id-number"
                      placeholder="Enter ID number"
                      value={directorForm.idNumber}
                      onChange={(e) => setDirectorForm({ ...directorForm, idNumber: e.target.value })}
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="director-position">Position (Optional)</Label>
                  <Input
                    id="director-position"
                    placeholder="Enter position"
                    value={directorForm.position}
                    onChange={(e) => setDirectorForm({ ...directorForm, position: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDirectorDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={addDirector}>
                  Add Director
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Shareholders */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold">Shareholders</Label>
          
          {formData.shareholders.length > 0 && (
            <div className="space-y-2">
              {formData.shareholders.map((shareholder, index) => (
                <div key={index} className="p-2 border rounded-md">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{shareholder.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Ownership: {shareholder.ownership}% • Type: {shareholder.type}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeShareholder(index)}
                      className="h-6 w-6 p-0 ml-2 flex-shrink-0"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Button
            type="button"
            onClick={() => setShareholderDialogOpen(true)}
            variant="outline"
            className="w-full"
            size="sm"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Shareholder
          </Button>

          {formData.shareholders.length === 0 && (
            <p className="text-xs text-muted-foreground italic">Click "Add Shareholder" to add at least one shareholder</p>
          )}
          {errors.shareholders && (
            <p className="text-xs text-destructive mt-2">At least one shareholder is required</p>
          )}

          <Dialog open={shareholderDialogOpen} onOpenChange={setShareholderDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Shareholder</DialogTitle>
                <DialogDescription>
                  Please provide the shareholder's information. All fields marked with * are required.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="shareholder-name">Name *</Label>
                  <Input
                    id="shareholder-name"
                    placeholder="Enter name"
                    value={shareholderForm.name}
                    onChange={(e) => setShareholderForm({ ...shareholderForm, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 flex-1">
                    <Label htmlFor="shareholder-type">Type *</Label>
                    <Select
                      value={shareholderForm.type}
                      onValueChange={(value) => setShareholderForm({ ...shareholderForm, type: value })}
                    >
                      <SelectTrigger id="shareholder-type" className="w-full">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {SHAREHOLDER_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label htmlFor="shareholder-ownership">Ownership % *</Label>
                    <Input
                      id="shareholder-ownership"
                      type="number"
                      placeholder="Enter ownership percentage"
                      value={shareholderForm.ownership}
                      onChange={(e) => setShareholderForm({ ...shareholderForm, ownership: e.target.value })}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShareholderDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={addShareholder}>
                  Add Shareholder
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

