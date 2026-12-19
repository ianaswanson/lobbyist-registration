"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Gavel,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  AlertCircle,
} from "lucide-react";

const violationTypeLabels: Record<string, string> = {
  LATE_REGISTRATION: "Late Registration",
  LATE_REPORT: "Late Report",
  MISSING_REPORT: "Missing Report",
  FALSE_STATEMENT: "False Statement",
  PROHIBITED_CONDUCT: "Prohibited Conduct",
  MISSING_AUTHORIZATION: "Missing Authorization",
  OTHER: "Other",
};

const appealStatusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  SCHEDULED: "bg-primary/20 text-primary",
  DECIDED: "bg-gray-100 text-gray-800",
};

export function AppealsClient() {
  const [appeals, setAppeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedAppeal, setSelectedAppeal] = useState<any>(null);
  const [decisionDialogOpen, setDecisionDialogOpen] = useState(false);
  const [decisionText, setDecisionText] = useState("");
  const [decisionOutcome, setDecisionOutcome] = useState<
    "UPHELD" | "OVERTURNED" | null
  >(null);
  const [hearingDate, setHearingDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetchAppeals();
  }, []);

  const fetchAppeals = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/appeals");
      if (response.ok) {
        const data = await response.json();
        setAppeals(data);
      }
    } catch (error) {
      console.error("Error fetching appeals:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleHearing = async (appealId: string) => {
    if (!hearingDate) {
      setMessage({ type: "error", text: "Please select a hearing date" });
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/appeals/${appealId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "SCHEDULED",
          hearingDate,
        }),
      });

      if (response.ok) {
        setMessage({
          type: "success",
          text: "Hearing scheduled successfully!",
        });
        setHearingDate("");
        setReviewDialogOpen(false);
        fetchAppeals();

        // Clear message after 5 seconds
        setTimeout(() => setMessage(null), 5000);
      } else {
        const error = await response.json();
        setMessage({
          type: "error",
          text: error.error || "Failed to schedule hearing",
        });
      }
    } catch (error) {
      console.error("Error scheduling hearing:", error);
      setMessage({
        type: "error",
        text: "Error scheduling hearing. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecideAppeal = async () => {
    if (!selectedAppeal || !decisionOutcome || !decisionText.trim()) {
      setMessage({
        type: "error",
        text: "Please provide both outcome and decision text",
      });
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/appeals/${selectedAppeal.id}/decide`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          outcome: decisionOutcome,
          decision: decisionText,
        }),
      });

      if (response.ok) {
        setMessage({
          type: "success",
          text: `Appeal ${decisionOutcome.toLowerCase()} successfully!`,
        });
        setDecisionDialogOpen(false);
        setDecisionText("");
        setDecisionOutcome(null);
        fetchAppeals();

        // Clear message after 5 seconds
        setTimeout(() => setMessage(null), 5000);
      } else {
        const error = await response.json();
        setMessage({
          type: "error",
          text: error.error || "Failed to decide appeal",
        });
      }
    } catch (error) {
      console.error("Error deciding appeal:", error);
      setMessage({
        type: "error",
        text: "Error deciding appeal. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewDialog = (appeal: any) => {
    setSelectedAppeal(appeal);
    setReviewDialogOpen(true);
  };

  const openDecisionDialog = (appeal: any) => {
    setSelectedAppeal(appeal);
    setDecisionText("");
    setDecisionOutcome(null);
    setDecisionDialogOpen(true);
  };

  const filterAppealsByStatus = (status: string) => {
    if (status === "all") return appeals;
    return appeals.filter((a) => a.status === status);
  };

  const getDaysUntilDeadline = (appealDeadline: string) => {
    const deadline = new Date(appealDeadline);
    const now = new Date();
    const diff = deadline.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const getDaysSinceSubmission = (submittedDate: string) => {
    const submitted = new Date(submittedDate);
    const now = new Date();
    const diff = now.getTime() - submitted.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading appeals...</div>
      </div>
    );
  }

  const pendingCount = appeals.filter((a) => a.status === "PENDING").length;
  const scheduledCount = appeals.filter((a) => a.status === "SCHEDULED").length;
  const decidedCount = appeals.filter((a) => a.status === "DECIDED").length;

  return (
    <div className="container mx-auto max-w-7xl py-8">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold tracking-tight">
          Appeals Review
        </h1>
        <p className="text-muted-foreground">
          Review and decide on violation appeals per §3.809 (30-day appeal
          window)
        </p>
      </div>

      {/* Success/Error Message */}
      {message && (
        <Alert
          className={`mb-6 ${
            message.type === "success"
              ? "border-success/30 bg-success/10"
              : "bg-destructive/10 border-red-200"
          }`}
        >
          <AlertCircle
            className={`h-4 w-4 ${
              message.type === "success" ? "text-success" : "text-destructive"
            }`}
          />
          <AlertTitle
            className={
              message.type === "success"
                ? "text-success-foreground"
                : "text-red-800"
            }
          >
            {message.type === "success" ? "Success" : "Error"}
          </AlertTitle>
          <AlertDescription
            className={
              message.type === "success" ? "text-success" : "text-destructive"
            }
          >
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary Cards */}
      <div className="mb-8 grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Review
            </CardTitle>
            <Clock className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount}</div>
            <p className="text-muted-foreground text-xs">Awaiting decision</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Hearings Scheduled
            </CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scheduledCount}</div>
            <p className="text-muted-foreground text-xs">Upcoming hearings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Decided</CardTitle>
            <Gavel className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{decidedCount}</div>
            <p className="text-muted-foreground text-xs">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appeals</CardTitle>
            <FileText className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appeals.length}</div>
            <p className="text-muted-foreground text-xs">All time</p>
          </CardContent>
        </Card>
      </div>

      {/* Appeals Table with Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Appeal Records</CardTitle>
          <CardDescription>
            Review submitted appeals and make decisions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="PENDING" className="w-full">
            <TabsList>
              <TabsTrigger value="PENDING">
                Pending ({pendingCount})
              </TabsTrigger>
              <TabsTrigger value="SCHEDULED">
                Scheduled ({scheduledCount})
              </TabsTrigger>
              <TabsTrigger value="DECIDED">
                Decided ({decidedCount})
              </TabsTrigger>
              <TabsTrigger value="all">All Appeals</TabsTrigger>
            </TabsList>

            {["PENDING", "SCHEDULED", "DECIDED", "all"].map((tab) => (
              <TabsContent key={tab} value={tab} className="mt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Violation</TableHead>
                      <TableHead>Fine Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Deadline</TableHead>
                      <TableHead>Days Pending</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filterAppealsByStatus(tab).length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="text-muted-foreground py-8 text-center"
                        >
                          No appeals found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filterAppealsByStatus(tab).map((appeal) => {
                        const daysPending = getDaysSinceSubmission(
                          appeal.submittedDate
                        );
                        const daysUntilDeadline = getDaysUntilDeadline(
                          appeal.appealDeadline
                        );
                        const isUrgent = daysPending > 20;

                        return (
                          <TableRow
                            key={appeal.id}
                            className={isUrgent ? "bg-destructive/10" : ""}
                          >
                            <TableCell className="text-sm">
                              {new Date(
                                appeal.submittedDate
                              ).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <div>
                                <Badge variant="outline" className="mb-1">
                                  {
                                    violationTypeLabels[
                                      appeal.violation.violationType
                                    ]
                                  }
                                </Badge>
                                <div className="text-muted-foreground text-xs">
                                  {appeal.violation.entityType}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-semibold">
                                ${appeal.violation.fineAmount}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={appealStatusColors[appeal.status]}
                              >
                                {appeal.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              <div>
                                {new Date(
                                  appeal.appealDeadline
                                ).toLocaleDateString()}
                              </div>
                              <div
                                className={`text-xs ${daysUntilDeadline <= 7 ? "text-destructive font-semibold" : "text-muted-foreground"}`}
                              >
                                {daysUntilDeadline > 0
                                  ? `${daysUntilDeadline} days left`
                                  : "Expired"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span
                                className={
                                  isUrgent
                                    ? "text-destructive font-semibold"
                                    : ""
                                }
                              >
                                {daysPending} days
                              </span>
                            </TableCell>
                            <TableCell className="space-x-2 text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openReviewDialog(appeal)}
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                              {appeal.status !== "DECIDED" && (
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => openDecisionDialog(appeal)}
                                >
                                  <Gavel className="mr-1 h-4 w-4" />
                                  Decide
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Appeal Details</DialogTitle>
            <DialogDescription>
              Review the appeal and violation details
            </DialogDescription>
          </DialogHeader>

          {selectedAppeal && (
            <div className="space-y-4 py-4">
              {/* Violation Info */}
              <Alert>
                <FileText className="h-4 w-4" />
                <AlertTitle>Violation Details</AlertTitle>
                <AlertDescription>
                  <div className="mt-2 space-y-1 text-sm">
                    <div>
                      <strong>Type:</strong>{" "}
                      {
                        violationTypeLabels[
                          selectedAppeal.violation.violationType
                        ]
                      }
                    </div>
                    <div>
                      <strong>Fine:</strong> $
                      {selectedAppeal.violation.fineAmount}
                    </div>
                    <div>
                      <strong>Issued:</strong>{" "}
                      {new Date(
                        selectedAppeal.violation.issuedDate
                      ).toLocaleDateString()}
                    </div>
                    <div>
                      <strong>Description:</strong>{" "}
                      {selectedAppeal.violation.description}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Appeal Reason */}
              <div>
                <Label className="text-sm font-semibold">
                  Appellant&apos;s Reason
                </Label>
                <div className="mt-2 rounded-md bg-gray-50 p-4 text-sm">
                  {selectedAppeal.reason}
                </div>
              </div>

              {/* Timeline */}
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <Label className="text-muted-foreground">Submitted</Label>
                  <p>
                    {new Date(
                      selectedAppeal.submittedDate
                    ).toLocaleDateString()}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {getDaysSinceSubmission(selectedAppeal.submittedDate)} days
                    ago
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Deadline</Label>
                  <p>
                    {new Date(
                      selectedAppeal.appealDeadline
                    ).toLocaleDateString()}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {getDaysUntilDeadline(selectedAppeal.appealDeadline)} days
                    remaining
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge className={appealStatusColors[selectedAppeal.status]}>
                    {selectedAppeal.status}
                  </Badge>
                </div>
              </div>

              {/* Schedule Hearing */}
              {selectedAppeal.status === "PENDING" && (
                <div className="space-y-2">
                  <Label htmlFor="hearing-date">
                    Schedule Hearing (Optional)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="hearing-date"
                      type="datetime-local"
                      value={hearingDate}
                      onChange={(e) => setHearingDate(e.target.value)}
                    />
                    <Button
                      onClick={() => handleScheduleHearing(selectedAppeal.id)}
                      disabled={submitting || !hearingDate}
                    >
                      Schedule
                    </Button>
                  </div>
                </div>
              )}

              {/* Hearing Date Display */}
              {selectedAppeal.hearingDate && (
                <Alert className="bg-primary/10 border-blue-200">
                  <Calendar className="text-primary h-4 w-4" />
                  <AlertTitle className="text-primary">
                    Hearing Scheduled
                  </AlertTitle>
                  <AlertDescription className="text-primary">
                    {new Date(selectedAppeal.hearingDate).toLocaleString()}
                  </AlertDescription>
                </Alert>
              )}

              {/* Decision Display */}
              {selectedAppeal.status === "DECIDED" && (
                <Alert>
                  <Gavel className="h-4 w-4" />
                  <AlertTitle>Decision</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2">
                      <div className="mb-2 font-semibold">
                        Decided:{" "}
                        {new Date(
                          selectedAppeal.decidedAt
                        ).toLocaleDateString()}
                      </div>
                      <div>{selectedAppeal.decision}</div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewDialogOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Decision Dialog */}
      <Dialog open={decisionDialogOpen} onOpenChange={setDecisionDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Decide Appeal</DialogTitle>
            <DialogDescription>
              Make a final decision on this appeal. This action updates the
              violation status.
            </DialogDescription>
          </DialogHeader>

          {selectedAppeal && (
            <div className="space-y-4 py-4">
              {/* Quick Summary */}
              <div className="rounded-md bg-gray-50 p-3 text-sm">
                <strong>Violation:</strong>{" "}
                {violationTypeLabels[selectedAppeal.violation.violationType]} -
                ${selectedAppeal.violation.fineAmount} fine
              </div>

              {/* Outcome Selection */}
              <div className="space-y-3">
                <Label>Decision Outcome *</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setDecisionOutcome("UPHELD")}
                    className={`rounded-lg border-2 p-4 text-left transition-colors ${
                      decisionOutcome === "UPHELD"
                        ? "border-destructive bg-destructive/10"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <XCircle className="text-destructive h-5 w-5" />
                      <span className="font-semibold">Uphold Fine</span>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      The violation stands. Fine remains in effect.
                    </p>
                  </button>

                  <button
                    onClick={() => setDecisionOutcome("OVERTURNED")}
                    className={`rounded-lg border-2 p-4 text-left transition-colors ${
                      decisionOutcome === "OVERTURNED"
                        ? "border-success bg-success/10"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <CheckCircle className="text-success h-5 w-5" />
                      <span className="font-semibold">Overturn Fine</span>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      The violation is dismissed. Fine is removed.
                    </p>
                  </button>
                </div>
              </div>

              {/* Decision Text */}
              <div className="space-y-2">
                <Label htmlFor="decision-text">Decision Explanation *</Label>
                <Textarea
                  id="decision-text"
                  value={decisionText}
                  onChange={(e) => setDecisionText(e.target.value)}
                  placeholder="Provide a clear explanation of your decision, including any reasoning or findings..."
                  rows={6}
                  className="resize-none"
                />
                <p className="text-muted-foreground text-xs">
                  This will be communicated to the appellant and recorded in the
                  violation record.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDecisionDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDecideAppeal}
              disabled={
                submitting ||
                !decisionOutcome ||
                decisionText.trim().length < 20
              }
              className={
                decisionOutcome === "UPHELD"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-success hover:bg-success"
              }
            >
              {submitting
                ? "Submitting..."
                : `${decisionOutcome || "Decide"} Appeal`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
