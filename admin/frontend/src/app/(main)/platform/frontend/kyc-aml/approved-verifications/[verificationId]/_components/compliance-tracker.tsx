"use client";

import {
  CheckCircle,
  Clock,
  AlertCircle,
  Shield,
  UserCheck,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useState } from "react";

interface ComplianceStep {
  step: number;
  stepKey?: string; // Backend step key (e.g., "documentValidation", "businessRegistration")
  title: string;
  description: string;
  status: "pending" | "in_progress" | "completed" | "failed";
  rejectionReason?: string;
}

interface ComplianceTrackerProps {
  steps: ComplianceStep[];
  verificationId: string;
  onStepReview: (params: {
    verificationId: string;
    step: string;
    status: "COMPLETED" | "FAILED" | "IN_PROGRESS";
    reason?: string;
    notes?: string;
  }) => Promise<void> | void;
}

export function ComplianceTracker({
  steps,
  verificationId,
  onStepReview,
}: ComplianceTrackerProps) {
  const [reviewDialogOpen, setReviewDialogOpen] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<"COMPLETED" | "FAILED" | "IN_PROGRESS" | null>(null);
  const [reviewReason, setReviewReason] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReviewStep = async (step: ComplianceStep) => {
    if (!reviewStatus || !step.stepKey || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      // Use the stepKey directly from the step object
      await onStepReview({
        verificationId,
        step: step.stepKey,
        status: reviewStatus,
        reason: reviewReason || undefined,
        notes: reviewNotes || undefined,
      });
      
      setReviewDialogOpen(null);
      setReviewStatus(null);
      setReviewReason("");
      setReviewNotes("");
    } catch (error) {
      // Error handling is done in the mutation's onError callback
      console.error("Failed to review step:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStepIcon = (stepNumber: number, stepStatus: string) => {
    if (stepStatus === "failed") {
      return <AlertCircle className="h-5 w-5 text-red-500" />;
    }
    if (stepStatus === "completed") {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
    if (stepStatus === "in_progress") {
      return <Clock className="h-5 w-5 text-blue-500 animate-pulse" />;
    }
    return <Clock className="h-5 w-5 text-gray-400" />;
  };

  const completedSteps = steps.filter((step) => step.status === "completed").length;
  const progressPercentage = steps.length > 0 ? (completedSteps / steps.length) * 100 : 0;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Shield className="h-4 w-4" />
          Verification Progress
        </CardTitle>
        <CardDescription className="text-xs">
          Review and approve each verification step
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto space-y-4">
        {/* Progress Overview */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium">Overall Progress</span>
            <span className="text-xs text-muted-foreground">
              {completedSteps}/{steps.length}
            </span>
          </div>
          <Progress value={progressPercentage} className="h-1.5" />
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Started</span>
            <span>{Math.round(progressPercentage)}%</span>
            <span>Verified</span>
          </div>
        </div>

        {/* Steps List */}
        <div className="space-y-2">
          {steps.map((step) => (
            <div
              key={step.step}
              className={`flex items-start gap-2.5 p-3 rounded-lg border ${
                step.status === "failed"
                  ? "border-red-200 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/10"
                  : step.status === "completed"
                    ? "border-green-200 dark:border-green-900/50 bg-green-50/30 dark:bg-green-950/10"
                    : "border-border hover:bg-muted/50"
              } transition-colors`}
            >
              <div className="flex-shrink-0 mt-0.5">{getStepIcon(step.step, step.status)}</div>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-medium text-sm leading-tight">{step.title}</h4>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        step.status === "completed"
                          ? "default"
                          : step.status === "in_progress"
                            ? "secondary"
                            : step.status === "failed"
                              ? "destructive"
                              : "outline"
                      }
                      className="text-[10px] py-0 px-1.5 shrink-0"
                    >
                      {step.status === "completed"
                        ? "Done"
                        : step.status === "in_progress"
                          ? "Active"
                          : step.status === "failed"
                            ? "Failed"
                            : "Pending"}
                    </Badge>
                    {step.status !== "completed" && (
                      <Dialog
                        open={reviewDialogOpen === `step-${step.step}`}
                        onOpenChange={(open) =>
                          setReviewDialogOpen(open ? `step-${step.step}` : null)
                        }
                      >
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="h-7 text-xs">
                            Review
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Review Step: {step.title}</DialogTitle>
                            <DialogDescription>
                              Set the status for this verification step
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Status</Label>
                              <div className="flex gap-2 flex-wrap">
                                <Button
                                  type="button"
                                  variant={reviewStatus === "COMPLETED" ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => setReviewStatus("COMPLETED")}
                                  disabled={isSubmitting}
                                >
                                  {isSubmitting && reviewStatus === "COMPLETED" ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                  )}
                                  Approve
                                </Button>
                                <Button
                                  type="button"
                                  variant={reviewStatus === "IN_PROGRESS" ? "secondary" : "outline"}
                                  size="sm"
                                  onClick={() => setReviewStatus("IN_PROGRESS")}
                                  disabled={isSubmitting}
                                >
                                  {isSubmitting && reviewStatus === "IN_PROGRESS" ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <Clock className="h-4 w-4 mr-2" />
                                  )}
                                  In Progress
                                </Button>
                                <Button
                                  type="button"
                                  variant={reviewStatus === "FAILED" ? "destructive" : "outline"}
                                  size="sm"
                                  onClick={() => setReviewStatus("FAILED")}
                                  disabled={isSubmitting}
                                >
                                  {isSubmitting && reviewStatus === "FAILED" ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <AlertCircle className="h-4 w-4 mr-2" />
                                  )}
                                  Reject
                                </Button>
                              </div>
                            </div>
                            {reviewStatus === "FAILED" && (
                              <div className="space-y-2">
                                <Label htmlFor="review-reason">
                                  Rejection Reason <span className="text-red-500">*</span>
                                </Label>
                                <Textarea
                                  id="review-reason"
                                  placeholder="Enter the reason for rejection..."
                                  value={reviewReason}
                                  onChange={(e) => setReviewReason(e.target.value)}
                                  rows={3}
                                  required
                                />
                              </div>
                            )}
                            <div className="space-y-2">
                              <Label htmlFor="review-notes">Review Notes (Optional)</Label>
                              <Textarea
                                id="review-notes"
                                placeholder="Add any notes about this review..."
                                value={reviewNotes}
                                onChange={(e) => setReviewNotes(e.target.value)}
                                rows={3}
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              variant="outline"
                              onClick={() => {
                                setReviewDialogOpen(null);
                                setReviewStatus(null);
                                setReviewReason("");
                                setReviewNotes("");
                              }}
                              disabled={isSubmitting}
                            >
                              Cancel
                            </Button>
                            <Button
                              onClick={() => handleReviewStep(step)}
                              disabled={isSubmitting || !reviewStatus || (reviewStatus === "FAILED" && !reviewReason.trim())}
                            >
                              {isSubmitting ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Submitting...
                                </>
                              ) : (
                                "Submit Review"
                              )}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
                {step.status === "failed" && step.rejectionReason && (
                  <div className="text-xs text-red-600 bg-red-50 dark:bg-red-950/20 p-2 rounded border border-red-200 dark:border-red-900/50">
                    <div className="font-medium mb-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Verification Failed
                    </div>
                    <p className="leading-relaxed">{step.rejectionReason}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Support Information */}
        <div className="bg-muted p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium">Review Guidelines</span>
          </div>
          <div className="space-y-0.5 text-[10px] text-muted-foreground">
            <p>• Review each step carefully before approval</p>
            <p>• Provide clear rejection reasons when rejecting</p>
            <p>• All steps must be completed for final approval</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Map step number to backend step key
function getStepKey(stepNumber: number): string {
  const stepMap: Record<number, string> = {
    1: "documentValidation",
    2: "faceMatch",
    3: "sanctionsScreening",
    4: "addressValidation",
    5: "riskScoring",
    6: "approvalAudit",
    // Business steps
    7: "businessActivity",
    8: "riskAssessment",
  };
  return stepMap[stepNumber] || `step${stepNumber}`;
}

