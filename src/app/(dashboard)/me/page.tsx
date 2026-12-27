"use client";

import * as React from "react";
import { BriefcaseBusiness, IndianRupee, RotateCcw } from "lucide-react";

import { useSession } from "@/providers/session-provider";
import { PageTitle } from "@/components/common/PageTitle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaveApplyForm } from "@/features/leaves/components/LeaveApplyForm";
import { MyLeavesCard } from "@/features/leaves/components/MyLeavesCard";
import { useOwnProfile } from "@/features/leaves/hooks/use-own-profile";
import { useOwnLeaves } from "@/features/leaves/hooks/use-own-leaves";
import { ProfilePictureCard } from "@/features/profile/components/ProfilePictureCard";
import { formatDate, formatINR } from "@/lib/format";

function SalaryCard() {
  const {
    data: profile,
    isPending,
    isError,
    refetch,
    isFetching,
  } = useOwnProfile();

  return (
    <section className="rounded-card border border-border bg-surface p-5 sm:p-6 shadow-card">
      <header className="mb-5">
        <h2 className="eyebrow font-sans text-muted-foreground">
          <span className="font-mono">02</span>
          <span aria-hidden="true"> / </span>
          Your salary
        </h2>
        <p className="caption mt-1.5 text-muted-foreground">
          Your current compensation as recorded in the employee directory.
        </p>
      </header>

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-input border border-border bg-surface-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            We could not load your salary details. Please try again.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
            loading={isFetching}
          >
            <RotateCcw
              className="size-4"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            Try again
          </Button>
        </div>
      ) : isPending || !profile ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div className="rounded-input border border-border bg-background p-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <IndianRupee
                className="size-4"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className="caption">Annual salary</p>
            </div>
            <p className="mt-2 font-display text-3xl leading-tight tracking-[-0.02em] text-foreground">
              {formatINR(profile.salary)}
            </p>
            <p className="caption mt-1 text-muted-foreground">INR per annum</p>
          </div>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="caption text-muted-foreground">Employee ID</dt>
              <dd className="mt-1 font-mono text-xs text-foreground">
                {profile.employeeId}
              </dd>
            </div>
            <div>
              <dt className="caption text-muted-foreground">Designation</dt>
              <dd className="mt-1 text-sm text-foreground">
                {profile.designation}
              </dd>
            </div>
            <div>
              <dt className="caption text-muted-foreground">Department</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm text-foreground">
                <BriefcaseBusiness
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                {profile.department}
              </dd>
            </div>
            <div>
              <dt className="caption text-muted-foreground">Joining date</dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatDate(profile.joiningDate)}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}

export default function MePage() {
  const session = useSession();
  const leavesQuery = useOwnLeaves();

  return (
    <div className="space-y-6">
      <header>
        <div className="min-w-0">
          <p className="eyebrow text-muted-foreground">Profile</p>
          <div className="mt-1.5">
            <PageTitle>
              My <em>profile</em>
            </PageTitle>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Your profile picture, salary, leave applications and account
            details.
          </p>
        </div>
        <div className="mt-5 space-y-[3px]" aria-hidden="true">
          <div className="h-px bg-border" />
          <div className="h-px bg-border" />
        </div>
      </header>

      <ProfilePictureCard />

      <SalaryCard />

      <section className="rounded-card border border-border bg-surface p-5 sm:p-6 shadow-card">
        <header className="mb-5">
          <h2 className="eyebrow font-sans text-muted-foreground">
            <span className="font-mono">03</span>
            <span aria-hidden="true"> / </span>
            Apply for leave
          </h2>
          <p className="caption mt-1.5 text-muted-foreground">
            Submit a leave request for administrator approval.
          </p>
        </header>
        <LeaveApplyForm />
      </section>

      <MyLeavesCard
        leaves={leavesQuery.data}
        isPending={leavesQuery.isPending}
        isError={leavesQuery.isError}
        isFetching={leavesQuery.isFetching}
        onRetry={() => void leavesQuery.refetch()}
      />

      <section className="rounded-card border border-border bg-surface p-5 sm:p-6 shadow-card">
        <h2 className="eyebrow font-sans text-muted-foreground">
          <span className="font-mono">05</span>
          <span aria-hidden="true"> / </span>
          Account
        </h2>
        <dl className="mt-4 divide-y divide-border">
          <div className="grid grid-cols-2 gap-4 py-3">
            <div>
              <dt className="caption text-muted-foreground">Name</dt>
              <dd className="text-sm text-foreground">{session.name}</dd>
            </div>
            <div>
              <dt className="caption text-muted-foreground">Username</dt>
              <dd className="font-mono text-xs text-foreground">
                @{session.username}
              </dd>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 py-3">
            <div>
              <dt className="caption text-muted-foreground">Role</dt>
              <dd className="text-sm text-foreground capitalize">
                {session.role}
              </dd>
            </div>
            <div>
              <dt className="caption text-muted-foreground">
                Must change password
              </dt>
              <dd className="text-sm text-foreground">
                {session.mustChangePassword ? "Yes" : "No"}
              </dd>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 py-3">
            <div>
              <dt className="caption text-muted-foreground">Employee ref</dt>
              <dd className="font-mono text-xs text-foreground">
                {session.employeeRef ?? "—"}
              </dd>
            </div>
          </div>
        </dl>
      </section>
    </div>
  );
}
